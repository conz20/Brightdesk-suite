'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { generateKeyPairSync, sign } = require('node:crypto');
const {
  BRIGHTDESK_RELEASE_TARGETS,
  REQUIRED_ARTIFACTS
} = require('../src/release-manifest-trust');
const { createReleaseCatalogueStore } = require('../src/release-catalogue-store');
const {
  createReleaseCatalogueClient,
  LATEST_RELEASE_API_URL,
  RELEASE_MANIFEST_ASSET,
  RELEASE_SIGNATURE_ASSET
} = require('../src/release-catalogue-client');

function makeManifest(version) {
  return {
    schemaVersion: 1,
    releaseVersion: version,
    createdAt: '2026-12-12T00:00:00Z',
    repositories: BRIGHTDESK_RELEASE_TARGETS.map((target, index) => ({
      name: target.name,
      version,
      buildSource: {
        repository: target.sourceRepository,
        commit: (index + 1).toString(16).padStart(40, '0')
      },
      artifacts: REQUIRED_ARTIFACTS.map((artifact, artifactIndex) => ({
        platform: artifact.platform,
        format: artifact.format,
        file: target.name + '-' + version + '-' + artifact.format + artifact.extension,
        sizeBytes: 1024 + index + artifactIndex,
        sha256: (index + artifactIndex + 1).toString(16).padStart(64, '0'),
        minimumOsVersion: artifact.platform === 'windows-x64' ? '10.0.19045' : artifact.platform === 'macos-universal' ? '13.0.0' : '6.1.0'
      }))
    }))
  };
}

function signedFixture(version) {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  const manifestBytes = Buffer.from(JSON.stringify(makeManifest(version)), 'utf8');
  const signatureBytes = Buffer.from(JSON.stringify({
    schemaVersion: 1,
    algorithm: 'Ed25519',
    keyId: 'brightdesk-test-key',
    signature: sign(null, manifestBytes, privateKey).toString('base64')
  }), 'utf8');
  return {
    manifestBytes,
    signatureBytes,
    trustedKeys: {
      'brightdesk-test-key': publicKey.export({ type: 'spki', format: 'pem' })
    }
  };
}

async function temporaryStore(t) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'brightdesk-release-state-'));
  t.after(() => fs.rm(directory, { recursive: true, force: true }));
  return {
    directory,
    store: createReleaseCatalogueStore({
      filePath: path.join(directory, 'release-catalogue-state.json')
    })
  };
}

function releaseMetadata(version, manifestBytes, signatureBytes) {
  return {
    draft: false,
    prerelease: false,
    tag_name: 'v' + version,
    assets: [
      {
        name: RELEASE_MANIFEST_ASSET,
        size: manifestBytes.length,
        browser_download_url: 'https://github.com/conz20/Brightdesk-suite/releases/download/v' + version + '/' + RELEASE_MANIFEST_ASSET
      },
      {
        name: RELEASE_SIGNATURE_ASSET,
        size: signatureBytes.length,
        browser_download_url: 'https://github.com/conz20/Brightdesk-suite/releases/download/v' + version + '/' + RELEASE_SIGNATURE_ASSET
      }
    ]
  };
}

function releaseFetch(metadata, manifestBytes, signatureBytes) {
  return async (url) => {
    const target = String(url);
    if (target === LATEST_RELEASE_API_URL) {
      return new Response(JSON.stringify(metadata), { status: 200 });
    }
    if (target.endsWith('/' + RELEASE_MANIFEST_ASSET)) {
      return new Response(manifestBytes, { status: 200 });
    }
    if (target.endsWith('/' + RELEASE_SIGNATURE_ASSET)) {
      return new Response(signatureBytes, { status: 200 });
    }
    throw new Error('Unexpected test URL: ' + target);
  };
}

test('starts without an accepted release and persists a verified stable release', async t => {
  const { directory, store } = await temporaryStore(t);
  assert.equal(await store.readHighestAcceptedVersion(), null);

  const result = await store.acceptVerifiedRelease({
    verification: { valid: true, manifest: { releaseVersion: '0.2.0' } },
    installedVersion: '0.1.0'
  });

  assert.equal(result.accepted, true);
  assert.equal(result.persisted, true);
  assert.equal(result.nextHighestAcceptedVersion, '0.2.0');

  const reopened = createReleaseCatalogueStore({
    filePath: path.join(directory, 'release-catalogue-state.json')
  });
  assert.equal(await reopened.readHighestAcceptedVersion(), '0.2.0');
});

test('prevents replay of an older accepted release after the store is reopened', async t => {
  const { directory, store } = await temporaryStore(t);
  await store.acceptVerifiedRelease({
    verification: { valid: true, manifest: { releaseVersion: '0.3.0' } },
    installedVersion: '0.1.0'
  });
  const reopened = createReleaseCatalogueStore({
    filePath: path.join(directory, 'release-catalogue-state.json')
  });

  const result = await reopened.acceptVerifiedRelease({
    verification: { valid: true, manifest: { releaseVersion: '0.2.0' } },
    installedVersion: '0.1.0'
  });
  assert.equal(result.accepted, false);
  assert.equal(result.reason, 'replayed-release-blocked');
  assert.equal(await reopened.readHighestAcceptedVersion(), '0.3.0');
});

test('does not persist an unverified or downgraded catalogue', async t => {
  const { store } = await temporaryStore(t);
  const unverified = await store.acceptVerifiedRelease({
    verification: { valid: false, manifest: { releaseVersion: '0.2.0' } },
    installedVersion: '0.1.0'
  });
  assert.equal(unverified.accepted, false);
  assert.equal(unverified.reason, 'signature-not-verified');
  assert.equal(await store.readHighestAcceptedVersion(), null);

  const downgrade = await store.acceptVerifiedRelease({
    verification: { valid: true, manifest: { releaseVersion: '0.0.9' } },
    installedVersion: '0.1.0'
  });
  assert.equal(downgrade.accepted, false);
  assert.equal(downgrade.reason, 'downgrade-blocked');
  assert.equal(await store.readHighestAcceptedVersion(), null);
});

test('fails closed when the persisted anti-replay state is malformed', async t => {
  const { directory, store } = await temporaryStore(t);
  const statePath = path.join(directory, 'release-catalogue-state.json');
  await fs.writeFile(statePath, '{"schemaVersion":1,"highestAcceptedVersion":"latest"}\n');

  await assert.rejects(store.readHighestAcceptedVersion(), error => {
    assert.equal(error.code, 'RELEASE_CATALOGUE_STATE_INVALID');
    return true;
  });
});

test('fails closed when the persisted state path is a symbolic link', async t => {
  if (process.platform === 'win32') return;
  const { directory, store } = await temporaryStore(t);
  const statePath = path.join(directory, 'release-catalogue-state.json');
  const targetPath = path.join(directory, 'state-target.json');
  await fs.writeFile(targetPath, '{"schemaVersion":1,"highestAcceptedVersion":"0.2.0"}\n');
  await fs.symlink(targetPath, statePath);

  await assert.rejects(store.readHighestAcceptedVersion(), error => {
    assert.equal(error.code, 'RELEASE_CATALOGUE_STATE_INVALID');
    return true;
  });
});

test('does not make a network request until an owner-approved public key is pinned', async () => {
  let requestCount = 0;
  const client = createReleaseCatalogueClient({
    trustedKeys: {},
    installedVersion: '0.1.0',
    store: { acceptVerifiedRelease: async () => { throw new Error('Must not be called.'); } },
    fetchImpl: async () => { requestCount += 1; throw new Error('Unexpected network request.'); }
  });

  const result = await client.checkForLatestRelease();
  assert.equal(result.status, 'not-configured');
  assert.equal(result.reason, 'trusted-public-key-not-provisioned');
  assert.equal(requestCount, 0);
});

test('downloads and verifies the exact signed latest release before accepting it', async t => {
  const fixture = signedFixture('0.2.0');
  const metadata = releaseMetadata('0.2.0', fixture.manifestBytes, fixture.signatureBytes);
  const { store } = await temporaryStore(t);
  const client = createReleaseCatalogueClient({
    trustedKeys: fixture.trustedKeys,
    installedVersion: '0.1.0',
    store,
    fetchImpl: releaseFetch(metadata, fixture.manifestBytes, fixture.signatureBytes)
  });

  const result = await client.checkForLatestRelease();
  assert.equal(result.status, 'update-available');
  assert.equal(result.accepted, true);
  assert.equal(result.releaseVersion, '0.2.0');
  assert.equal(result.repositoryCount, 11);
  assert.equal(result.artifactCount, 66);
  assert.equal(await store.readHighestAcceptedVersion(), '0.2.0');
});

test('rejects a signed manifest whose version does not match the official release tag', async t => {
  const fixture = signedFixture('0.2.0');
  const metadata = releaseMetadata('0.3.0', fixture.manifestBytes, fixture.signatureBytes);
  const { store } = await temporaryStore(t);
  const client = createReleaseCatalogueClient({
    trustedKeys: fixture.trustedKeys,
    installedVersion: '0.1.0',
    store,
    fetchImpl: releaseFetch(metadata, fixture.manifestBytes, fixture.signatureBytes)
  });

  await assert.rejects(client.checkForLatestRelease(), /does not match the official release tag/);
  assert.equal(await store.readHighestAcceptedVersion(), null);
});

test('rejects prerelease or draft releases for the stable customer catalogue', async t => {
  const fixture = signedFixture('0.2.0');
  const metadata = releaseMetadata('0.2.0', fixture.manifestBytes, fixture.signatureBytes);
  metadata.prerelease = true;
  const { store } = await temporaryStore(t);
  const client = createReleaseCatalogueClient({
    trustedKeys: fixture.trustedKeys,
    installedVersion: '0.1.0',
    store,
    fetchImpl: releaseFetch(metadata, fixture.manifestBytes, fixture.signatureBytes)
  });

  await assert.rejects(client.checkForLatestRelease(), /published stable release/);
  assert.equal(await store.readHighestAcceptedVersion(), null);
});

test('rejects release assets hosted outside the official Brightdesk GitHub repository', async t => {
  const fixture = signedFixture('0.2.0');
  const metadata = releaseMetadata('0.2.0', fixture.manifestBytes, fixture.signatureBytes);
  metadata.assets[0].browser_download_url = 'https://example.com/brightdesk-release-manifest.json';
  const { store } = await temporaryStore(t);
  const client = createReleaseCatalogueClient({
    trustedKeys: fixture.trustedKeys,
    installedVersion: '0.1.0',
    store,
    fetchImpl: releaseFetch(metadata, fixture.manifestBytes, fixture.signatureBytes)
  });

  await assert.rejects(client.checkForLatestRelease(), /official Brightdesk release asset URL/);
  assert.equal(await store.readHighestAcceptedVersion(), null);
});

test('rejects an asset download redirect to an untrusted host', async t => {
  const fixture = signedFixture('0.2.0');
  const metadata = releaseMetadata('0.2.0', fixture.manifestBytes, fixture.signatureBytes);
  const { store } = await temporaryStore(t);
  const client = createReleaseCatalogueClient({
    trustedKeys: fixture.trustedKeys,
    installedVersion: '0.1.0',
    store,
    fetchImpl: async url => {
      if (String(url) === LATEST_RELEASE_API_URL) {
        return new Response(JSON.stringify(metadata), { status: 200 });
      }
      return new Response(null, {
        status: 302,
        headers: { location: 'https://example.com/evil.bin' }
      });
    }
  });

  await assert.rejects(client.checkForLatestRelease(), /untrusted release asset redirect/);
  assert.equal(await store.readHighestAcceptedVersion(), null);
});


test('returns only the signed installer for the requested product and local platform', async t => {
  const fixture = signedFixture('0.2.0');
  const metadata = releaseMetadata('0.2.0', fixture.manifestBytes, fixture.signatureBytes);
  const { store } = await temporaryStore(t);
  const client = createReleaseCatalogueClient({
    trustedKeys: fixture.trustedKeys,
    installedVersion: '0.1.0',
    store,
    fetchImpl: releaseFetch(metadata, fixture.manifestBytes, fixture.signatureBytes)
  });

  await assert.rejects(
    Promise.resolve().then(() => client.getVerifiedInstaller('pages', 'win32', 'x64')),
    /check the signed release catalogue/i
  );

  const checked = await client.checkForLatestRelease();
  assert.equal(checked.accepted, true);
  const pagesRelease = checked.products.find(item => item.applicationId === 'pages');
  assert.equal(pagesRelease.version, '0.2.0');
  assert.deepEqual(
    pagesRelease.artifacts.map(item => [item.platform, item.format, item.minimumOsVersion]),
    [
      ['windows-x64', 'nsis', '10.0.19045'],
      ['macos-universal', 'dmg', '13.0.0'],
      ['macos-universal', 'pkg', '13.0.0'],
      ['macos-universal', 'zip', '13.0.0'],
      ['linux-x64', 'appimage', '6.1.0'],
      ['linux-x64', 'deb', '6.1.0']
    ]
  );

  const windows = client.getVerifiedInstaller('pages', 'win32', 'x64');
  assert.equal(windows.applicationId, 'pages');
  assert.equal(windows.repository, 'Brightdesk-Pages');
  assert.equal(windows.version, '0.2.0');
  assert.equal(windows.platform, 'windows-x64');
  assert.equal(windows.format, 'nsis');
  assert.equal(windows.file, 'Brightdesk-Pages-0.2.0-nsis.exe');
  assert.equal(windows.downloadUrl, 'https://github.com/conz20/Brightdesk-suite/releases/download/v0.2.0/Brightdesk-Pages-0.2.0-nsis.exe');
  assert.match(windows.sha256, /^[a-f0-9]{64}$/);
  assert.equal(windows.sizeBytes, 1025);
  assert.equal(windows.minimumOsVersion, '10.0.19045');

  const mac = client.getVerifiedInstaller('notes', 'darwin', 'arm64');
  assert.equal(mac.repository, 'Brightdesk-Notes');
  assert.equal(mac.platform, 'macos-universal');
  assert.equal(mac.format, 'pkg');

  const linux = client.getVerifiedInstaller('todo', 'linux', 'x64');
  assert.equal(linux.repository, 'Brightdesk-To-Do');
  assert.equal(linux.platform, 'linux-x64');
  assert.equal(linux.format, 'deb');
  const appImage = client.getVerifiedInstaller('todo', 'linux', 'x64', 'appimage');
  assert.equal(appImage.repository, 'Brightdesk-To-Do');
  assert.equal(appImage.platform, 'linux-x64');
  assert.equal(appImage.format, 'appimage');
  assert.ok(appImage.file.endsWith('.AppImage'));
});

test('refuses unknown products and unsupported operating-system architectures', async t => {
  const fixture = signedFixture('0.2.0');
  const metadata = releaseMetadata('0.2.0', fixture.manifestBytes, fixture.signatureBytes);
  const { store } = await temporaryStore(t);
  const client = createReleaseCatalogueClient({
    trustedKeys: fixture.trustedKeys,
    installedVersion: '0.1.0',
    store,
    fetchImpl: releaseFetch(metadata, fixture.manifestBytes, fixture.signatureBytes)
  });
  await client.checkForLatestRelease();

  assert.throws(() => client.getVerifiedInstaller('outlook', 'win32', 'x64'), /approved Brightdesk product/i);
  assert.throws(() => client.getVerifiedInstaller('pages', 'win32', 'arm64'), /not available for this operating system and architecture/i);
  assert.throws(() => client.getVerifiedInstaller('pages', 'linux', 'arm64'), /not available for this operating system and architecture/i);
});

test('does not expose installer metadata when the public-key allow-list is empty', () => {
  const client = createReleaseCatalogueClient({
    trustedKeys: {},
    installedVersion: '0.1.0',
    store: { acceptVerifiedRelease: async () => { throw new Error('Must not be called.'); } },
    fetchImpl: async () => { throw new Error('No request is expected.'); }
  });

  assert.throws(() => client.getVerifiedInstaller('pages', 'win32', 'x64'), /check the signed release catalogue/i);
});
