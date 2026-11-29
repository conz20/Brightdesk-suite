'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { PRODUCT_REPOSITORIES, RELEASE_ASSET_REPOSITORY } = require('../src/product-release-manifest');
const { createReleaseManifest } = require('../scripts/create-release-manifest');

const RELEASE_VERSION = '0.1.0';
const RUN_ID = '123456789';
const EXTENSIONS = {
  win: ['.exe'],
  mac: ['.dmg', '.pkg', '.zip'],
  linux: ['.AppImage', '.deb']
};
const ARCHITECTURES = { win: 'x64', mac: 'universal', linux: 'x64' };

function buildFixtures() {
  const products = [
    ...Object.entries(PRODUCT_REPOSITORIES).map(([productId, sourceRepository]) => ({
      productId,
      sourceRepository,
      sourceCommit: (Object.keys(PRODUCT_REPOSITORIES).indexOf(productId) + 1).toString(16).padStart(40, '0')
    })),
    { productId: 'suite', sourceRepository: RELEASE_ASSET_REPOSITORY, sourceCommit: 'f'.repeat(40) }
  ];

  return products.flatMap(product => ['win', 'mac', 'linux'].map(platform => ({
    ...product,
    version: RELEASE_VERSION,
    platform,
    runner: platform === 'win' ? 'windows-latest' : platform === 'mac' ? 'macos-latest' : 'ubuntu-latest',
    artifactName: 'Brightdesk-' + product.productId + '-' + platform
  })));
}

function createArtifactTree(t, builds) {
  const artifactRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'brightdesk-release-artifacts-'));
  const outputDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'brightdesk-release-output-'));
  t.after(() => {
    fs.rmSync(artifactRoot, { recursive: true, force: true });
    fs.rmSync(outputDirectory, { recursive: true, force: true });
  });

  for (const build of builds) {
    const directory = path.join(artifactRoot, build.artifactName, 'release', 'apps', build.productId);
    fs.mkdirSync(directory, { recursive: true });
    const repositoryName = build.productId === 'suite'
      ? 'Brightdesk-Office-Suite'
      : build.sourceRepository.split('/')[1];
    for (const extension of EXTENSIONS[build.platform]) {
      const architecture = build.platform === 'linux' && extension === '.AppImage'
        ? 'x86_64'
        : build.platform === 'linux' && extension === '.deb'
          ? 'amd64'
          : ARCHITECTURES[build.platform];
      const filename = repositoryName + '-' + RELEASE_VERSION + '-' + architecture + extension;
      fs.writeFileSync(path.join(directory, filename), 'fixture bytes for ' + build.artifactName + ' ' + extension);
    }
    fs.writeFileSync(path.join(directory, 'SHA256SUMS-' + build.platform + '.txt'), 'intermediate checksum file\n');
  }

  return { artifactRoot, outputDirectory };
}

test('collects exactly 66 packages and writes the trusted manifest and checksum file', async t => {
  const builds = buildFixtures();
  const { artifactRoot, outputDirectory } = createArtifactTree(t, builds);
  const result = await createReleaseManifest({
    artifactRoot,
    outputDirectory,
    builds,
    version: RELEASE_VERSION,
    runId: RUN_ID,
    owner: 'conz20'
  });

  assert.equal(result.packageCount, 66);
  assert.equal(result.productCount, 11);
  assert.equal(result.version, RELEASE_VERSION);
  assert.equal(fs.existsSync(path.join(outputDirectory, 'brightdesk-release-manifest.json')), true);
  assert.equal(fs.existsSync(path.join(outputDirectory, 'SHA256SUMS.txt')), true);

  const manifest = JSON.parse(fs.readFileSync(path.join(outputDirectory, 'brightdesk-release-manifest.json'), 'utf8'));
  assert.equal(manifest.schemaVersion, 1);
  assert.equal(manifest.packages.length, 66);
  assert.equal(new Set(manifest.packages.map(item => item.productId)).size, 11);
  assert.ok(manifest.packages.every(item => item.buildWorkflowRunUrl === 'https://github.com/conz20/Brightdesk-suite/actions/runs/' + RUN_ID));
  assert.ok(manifest.packages.every(item => item.downloadUrl.startsWith('https://github.com/conz20/Brightdesk-suite/releases/download/v0.1.0/')));

  const sums = fs.readFileSync(path.join(outputDirectory, 'SHA256SUMS.txt'), 'utf8').trim().split('\n');
  assert.equal(sums.length, 66);
  assert.equal(fs.readdirSync(outputDirectory).length, 68);
});

test('fails closed when any platform artifact is missing an installer format', async t => {
  const builds = buildFixtures();
  const { artifactRoot, outputDirectory } = createArtifactTree(t, builds);
  const missingBuild = builds.find(item => item.productId === 'notes' && item.platform === 'mac');
  const directory = path.join(artifactRoot, missingBuild.artifactName, 'release', 'apps', 'notes');
  fs.unlinkSync(path.join(directory, 'Brightdesk-Notes-0.1.0-universal.pkg'));

  await assert.rejects(
    createReleaseManifest({ artifactRoot, outputDirectory, builds, version: RELEASE_VERSION, runId: RUN_ID, owner: 'conz20' }),
    /must contain exactly the expected installer formats/
  );
});

test('rejects inconsistent source commits between platform builds for the same product', async t => {
  const builds = buildFixtures();
  const { artifactRoot, outputDirectory } = createArtifactTree(t, builds);
  const changed = builds.find(item => item.productId === 'pages' && item.platform === 'mac');
  changed.sourceCommit = 'e'.repeat(40);

  await assert.rejects(
    createReleaseManifest({ artifactRoot, outputDirectory, builds, version: RELEASE_VERSION, runId: RUN_ID, owner: 'conz20' }),
    /same source commit/
  );
});

test('rejects missing or duplicated build matrix entries', async t => {
  const builds = buildFixtures();
  const { artifactRoot, outputDirectory } = createArtifactTree(t, builds);

  await assert.rejects(
    createReleaseManifest({ artifactRoot, outputDirectory, builds: builds.slice(1), version: RELEASE_VERSION, runId: RUN_ID, owner: 'conz20' }),
    /exactly 33 unique build entries/
  );

  const duplicated = [...builds, builds[0]];
  await assert.rejects(
    createReleaseManifest({ artifactRoot, outputDirectory, builds: duplicated, version: RELEASE_VERSION, runId: RUN_ID, owner: 'conz20' }),
    /exactly 33 unique build entries/
  );
});

test('rejects unapproved source repositories, runners and mismatched versions', async t => {
  const builds = buildFixtures();
  const { artifactRoot, outputDirectory } = createArtifactTree(t, builds);
  const badSource = builds.find(item => item.productId === 'notes');
  badSource.sourceRepository = 'conz20/Brightdesk-suite';
  await assert.rejects(
    createReleaseManifest({ artifactRoot, outputDirectory, builds, version: RELEASE_VERSION, runId: RUN_ID, owner: 'conz20' }),
    /approved source repository/
  );

  const wrongRunnerBuilds = buildFixtures();
  const wrongRunner = createArtifactTree(t, wrongRunnerBuilds);
  wrongRunnerBuilds.find(item => item.productId === 'pages' && item.platform === 'win').runner = 'self-hosted';
  await assert.rejects(
    createReleaseManifest({ ...wrongRunner, builds: wrongRunnerBuilds, version: RELEASE_VERSION, runId: RUN_ID, owner: 'conz20' }),
    /must use GitHub-hosted runner windows-latest/
  );

  const freshBuilds = buildFixtures();
  const fresh = createArtifactTree(t, freshBuilds);
  await assert.rejects(
    createReleaseManifest({ ...fresh, builds: freshBuilds, version: '0.2.0', runId: RUN_ID, owner: 'conz20' }),
    /must match the Suite release version/
  );
});
