'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { prepareSignedReleaseInputs, RELEASE_TARGETS, RELEASE_ARTIFACTS } = require('../scripts/prepare-signed-release');

const VERSION = '0.1.0';
const COMMIT = '1234567890abcdef1234567890abcdef12345678';
// Test-only fixture values; these are not customer support baselines.
const TEST_MINIMUM_OS_VERSIONS = Object.freeze({ windows: '10.0.19045', macos: '13.0.0', linux: '6.1.0' });

function artifactFilename(target, artifact) {
  const suffix = artifact.extension;
  if (target.id === null) {
    if (artifact.platform === 'linux-x64' && artifact.format === 'deb') {
      return 'brightdesk-office-suite-' + VERSION + '-x64' + suffix;
    }
    return 'Brightdesk-Office-Suite-' + VERSION + '-x64' + suffix;
  }
  const slug = target.slug;
  const prefix = artifact.platform === 'linux-x64'
    ? 'brightdesk-' + slug.toLowerCase()
    : 'Brightdesk-' + slug;
  return prefix + '-' + VERSION + '-x64' + suffix;
}

async function fixture(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'brightdesk-signed-release-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));

  for (const target of RELEASE_TARGETS) {
    for (const artifact of RELEASE_ARTIFACTS) {
      const platformDirectory = path.join(root, artifact.directory);
      const targetDirectory = target.id === null
        ? platformDirectory
        : path.join(platformDirectory, 'apps', target.id);
      await fs.mkdir(targetDirectory, { recursive: true });
      await fs.writeFile(
        path.join(targetDirectory, artifactFilename(target, artifact)),
        Buffer.from(target.name + ' ' + artifact.platform + ' ' + artifact.format)
      );
    }
  }
  return root;
}

test('stages exactly 66 real installers and emits canonical v1 build provenance', async t => {
  const releaseRoot = await fixture(t);
  const result = await prepareSignedReleaseInputs({
    releaseRoot,
    version: VERSION,
    commit: COMMIT,
    minimumOsVersions: TEST_MINIMUM_OS_VERSIONS,
    createdAt: '2026-12-12T00:00:00.000Z'
  });

  const input = JSON.parse(await fs.readFile(result.inputPath, 'utf8'));
  assert.equal(input.schemaVersion, 1);
  assert.equal(input.releaseVersion, VERSION);
  assert.equal(input.createdAt, '2026-12-12T00:00:00.000Z');
  assert.equal(input.repositories.length, 11);
  assert.equal(input.repositories.reduce((sum, repository) => sum + repository.artifacts.length, 0), 66);
  assert.equal(input.repositories[0].name, 'Brightdesk-suite');
  assert.equal(input.repositories[10].name, 'Brightdesk-Workspace');

  for (const repository of input.repositories) {
    assert.equal(repository.version, VERSION);
    assert.deepEqual(repository.buildSource, {
      repository: 'conz20/Brightdesk-suite',
      commit: COMMIT
    });
    assert.equal(repository.artifacts.length, 6);
    for (const artifact of repository.artifacts) {
      assert.equal(artifact.minimumOsVersion, artifact.platform === 'windows-x64' ? TEST_MINIMUM_OS_VERSIONS.windows : artifact.platform === 'macos-universal' ? TEST_MINIMUM_OS_VERSIONS.macos : TEST_MINIMUM_OS_VERSIONS.linux);
    }
  }

  const staged = await fs.readdir(result.artifactsDirectory);
  assert.equal(staged.length, 66);
  assert.equal(new Set(staged).size, 66);
  for (const name of staged) {
    const stat = await fs.lstat(path.join(result.artifactsDirectory, name));
    assert.equal(stat.isFile(), true);
    assert.equal(stat.isSymbolicLink(), false);
    assert.ok(stat.size > 0);
  }
});

test('requires explicit numeric Windows macOS and Linux kernel minimums', async t => {
  const releaseRoot = await fixture(t);
  await assert.rejects(
    prepareSignedReleaseInputs({ releaseRoot, version: VERSION, commit: COMMIT }),
    /explicit minimum Windows, macOS and Linux versions are required/i
  );
  await assert.rejects(
    prepareSignedReleaseInputs({
      releaseRoot,
      version: VERSION,
      commit: COMMIT,
      minimumOsVersions: { ...TEST_MINIMUM_OS_VERSIONS, linux: 'Ubuntu 22.04' }
    }),
    /explicit numeric minimum Linux kernel version/i
  );
  await assert.rejects(
    prepareSignedReleaseInputs({
      releaseRoot,
      version: VERSION,
      commit: COMMIT,
      minimumOsVersions: { ...TEST_MINIMUM_OS_VERSIONS, extra: '1.0' }
    }),
    /explicit minimum Windows, macOS and Linux versions are required/i
  );
});

test('rejects a missing installer instead of creating a manifest entry', async t => {
  const releaseRoot = await fixture(t);
  const target = RELEASE_TARGETS[2];
  const artifact = RELEASE_ARTIFACTS[4];
  const source = path.join(releaseRoot, artifact.directory, 'apps', target.id, artifactFilename(target, artifact));
  await fs.unlink(source);

  await assert.rejects(
    prepareSignedReleaseInputs({ releaseRoot, version: VERSION, commit: COMMIT, minimumOsVersions: TEST_MINIMUM_OS_VERSIONS }),
    /expected exactly one matching installer.*found 0/i
  );
});

test('rejects duplicated matching installer files instead of choosing one', async t => {
  const releaseRoot = await fixture(t);
  const target = RELEASE_TARGETS[1];
  const artifact = RELEASE_ARTIFACTS[0];
  const directory = path.join(releaseRoot, artifact.directory, 'apps', target.id);
  const original = artifactFilename(target, artifact);
  await fs.copyFile(path.join(directory, original), path.join(directory, original.replace('.exe', '-copy.exe')));

  await assert.rejects(
    prepareSignedReleaseInputs({ releaseRoot, version: VERSION, commit: COMMIT, minimumOsVersions: TEST_MINIMUM_OS_VERSIONS }),
    /expected exactly one matching installer.*found 2/i
  );
});

test('rejects symbolic links in the installer source tree', async t => {
  if (process.platform === 'win32') return;
  const releaseRoot = await fixture(t);
  const target = RELEASE_TARGETS[0];
  const artifact = RELEASE_ARTIFACTS[0];
  const directory = path.join(releaseRoot, artifact.directory);
  const link = path.join(directory, 'Brightdesk-unexpected.exe');
  await fs.symlink(path.join(directory, artifactFilename(target, artifact)), link);

  await assert.rejects(
    prepareSignedReleaseInputs({ releaseRoot, version: VERSION, commit: COMMIT, minimumOsVersions: TEST_MINIMUM_OS_VERSIONS }),
    /symbolic link/i
  );
});

test('rejects untrusted source versions and incomplete source commit metadata', async t => {
  const releaseRoot = await fixture(t);
  await assert.rejects(
    prepareSignedReleaseInputs({ releaseRoot, version: 'latest', commit: COMMIT, minimumOsVersions: TEST_MINIMUM_OS_VERSIONS }),
    /stable semantic version/i
  );
  await assert.rejects(
    prepareSignedReleaseInputs({ releaseRoot, version: VERSION, commit: 'not-a-commit', minimumOsVersions: TEST_MINIMUM_OS_VERSIONS }),
    /40-character .*source commit/i
  );
});

test('does not overwrite an existing release staging directory', async t => {
  const releaseRoot = await fixture(t);
  const work = path.join(releaseRoot, '.brightdesk-manifest-work');
  await fs.mkdir(work);
  await assert.rejects(
    prepareSignedReleaseInputs({ releaseRoot, version: VERSION, commit: COMMIT, minimumOsVersions: TEST_MINIMUM_OS_VERSIONS }),
    /already exists/i
  );
});

test('owner-gated collector pins Release Tools, creates a repository-scoped token and verifies the signed output', async () => {
  const workflow = await fs.readFile(path.join(__dirname, '..', '.github', 'workflows', 'build-release.yml'), 'utf8');
  const collect = workflow.split('  collect:')[1].split('  publish-release:')[0];
  assert.match(collect, /github\.actor == github\.repository_owner/);
  assert.match(collect, /github\.ref == 'refs\/heads\/main'/);
  assert.match(collect, /BRIGHTDESK_RELEASE_TOOLS_APP_ID/);
  assert.match(collect, /BRIGHTDESK_RELEASE_TOOLS_APP_PRIVATE_KEY/);
  assert.match(workflow, /minimum_windows_version/);
  assert.match(workflow, /minimum_macos_version/);
  assert.match(workflow, /minimum_linux_kernel_version/);
  assert.match(collect, /BRIGHTDESK_MINIMUM_WINDOWS_VERSION/);
  assert.match(collect, /BRIGHTDESK_MINIMUM_MACOS_VERSION/);
  assert.match(collect, /BRIGHTDESK_MINIMUM_LINUX_VERSION/);
  assert.match(collect, /permissions:\s*contents: read/);
  assert.match(collect, /a76d206f73fdf63823e96333f32668e134c04cdb/);
  assert.match(collect, /node --test \.release-tools\/test\/\*\.test\.mjs/);
  assert.match(collect, /release-manifest-builder\.mjs/);
  assert.match(collect, /sign-release-manifest\.mjs/);
  assert.match(collect, /BRIGHTDESK_RELEASE_SIGNING_PRIVATE_KEY/);
  assert.match(collect, /verify-release-signature-consumer\.js/);
  assert.ok(collect.indexOf('release-manifest-builder.mjs') < collect.indexOf('sign-release-manifest.mjs'));
  assert.ok(collect.indexOf('sign-release-manifest.mjs') < collect.indexOf('verify-release-signature-consumer.js'));
  assert.match(workflow, /files: release\/\*\*\/\*/);
});
