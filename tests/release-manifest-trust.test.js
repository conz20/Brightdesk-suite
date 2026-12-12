'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { generateKeyPairSync, sign } = require('node:crypto');
const {
  BRIGHTDESK_RELEASE_TARGETS,
  compareStableReleaseVersions,
  createReleaseAssetUrl,
  verifyBrightdeskReleaseManifest
} = require('../src/release-manifest-trust');

const MINIMUM_OS_BY_PLATFORM = {
  'windows-x64': '10.0.19045',
  'macos-universal': '13.0.0',
  'linux-x64': '6.1.0'
};

const FORMATS = [
  { platform: 'windows-x64', format: 'nsis', extension: '.exe' },
  { platform: 'macos-universal', format: 'dmg', extension: '.dmg' },
  { platform: 'macos-universal', format: 'pkg', extension: '.pkg' },
  { platform: 'macos-universal', format: 'zip', extension: '.zip' },
  { platform: 'linux-x64', format: 'appimage', extension: '.AppImage' },
  { platform: 'linux-x64', format: 'deb', extension: '.deb' }
];

function makeManifest(sourceMode = 'product-source') {
  return {
    schemaVersion: 1,
    releaseVersion: '0.1.0',
    createdAt: '2026-12-12T00:00:00Z',
    repositories: BRIGHTDESK_RELEASE_TARGETS.map((target, targetIndex) => ({
      name: target.name,
      version: '0.1.0',
      buildSource: {
        repository: sourceMode === 'embedded-suite' || target.name === 'Brightdesk-suite' ? 'conz20/Brightdesk-suite' : target.sourceRepository,
        commit: sourceMode === 'embedded-suite' ? '1'.repeat(40) : (targetIndex + 1).toString(16).padStart(40, '0')
      },
      artifacts: FORMATS.map((format, formatIndex) => ({
        platform: format.platform,
        format: format.format,
        file: target.name + '-' + format.platform + '-' + format.format + format.extension,
        sizeBytes: 1024 + targetIndex + formatIndex,
        sha256: (targetIndex + formatIndex + 1).toString(16).padStart(64, '0'),
        minimumOsVersion: MINIMUM_OS_BY_PLATFORM[format.platform]
      }))
    }))
  };
}

function signedFixture(manifest = makeManifest()) {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  const manifestBytes = Buffer.from(JSON.stringify(manifest), 'utf8');
  const signatureBytes = Buffer.from(JSON.stringify({
    schemaVersion: 1,
    algorithm: 'Ed25519',
    keyId: 'brightdesk-release-test-2026',
    signature: sign(null, manifestBytes, privateKey).toString('base64')
  }), 'utf8');
  return {
    manifest,
    manifestBytes,
    signatureBytes,
    trustedKeys: {
      'brightdesk-release-test-2026': publicKey.export({ type: 'spki', format: 'pem' })
    }
  };
}

test('the runtime target registry contains exactly the Suite and ten approved products', () => {
  assert.equal(BRIGHTDESK_RELEASE_TARGETS.length, 11);
  assert.deepEqual(BRIGHTDESK_RELEASE_TARGETS.map(item => item.name), [
    'Brightdesk-suite',
    'Brightdesk-Pages',
    'Brightdesk-Sheets',
    'Brightdesk-Decks',
    'Brightdesk-Notes',
    'Brightdesk-Database',
    'Brightdesk-Forms',
    'Brightdesk-Lists',
    'Brightdesk-Planner',
    'Brightdesk-To-Do',
    'Brightdesk-Workspace'
  ]);
});

test('accepts a valid signed Release Tools v1 manifest with 66 packages', () => {
  const fixture = signedFixture();
  const result = verifyBrightdeskReleaseManifest({
    manifestBytes: fixture.manifestBytes,
    signatureBytes: fixture.signatureBytes,
    trustedKeys: fixture.trustedKeys
  });

  assert.equal(result.valid, true);
  assert.equal(result.manifest.repositories.length, 11);
  assert.equal(result.artifactCount, 66);
  assert.equal(result.productBuildMode, 'product-source');
  assert.equal(result.manifest.releaseVersion, '0.1.0');
});

test('accepts the current embedded-workspace source mode when all targets record the exact Suite commit', () => {
  const fixture = signedFixture(makeManifest('embedded-suite'));
  const result = verifyBrightdeskReleaseManifest({
    manifestBytes: fixture.manifestBytes,
    signatureBytes: fixture.signatureBytes,
    trustedKeys: fixture.trustedKeys
  });
  assert.equal(result.artifactCount, 66);
  assert.equal(result.productBuildMode, 'embedded-suite');
});

test('rejects mixed embedded and product-source build provenance', () => {
  const manifest = makeManifest('embedded-suite');
  manifest.repositories[2].buildSource.repository = 'conz20/Brightdesk-Sheets';
  manifest.repositories[2].buildSource.commit = '2'.repeat(40);
  const fixture = signedFixture(manifest);
  assert.throws(() => verifyBrightdeskReleaseManifest({
    manifestBytes: fixture.manifestBytes,
    signatureBytes: fixture.signatureBytes,
    trustedKeys: fixture.trustedKeys
  }), error => error.code === 'BRIGHTDESK_RELEASE_MANIFEST_INVALID');
});

test('rejects an embedded product built from a different Suite commit', () => {
  const manifest = makeManifest('embedded-suite');
  manifest.repositories[2].buildSource.commit = '2'.repeat(40);
  const fixture = signedFixture(manifest);
  assert.throws(() => verifyBrightdeskReleaseManifest({
    manifestBytes: fixture.manifestBytes,
    signatureBytes: fixture.signatureBytes,
    trustedKeys: fixture.trustedKeys
  }), error => error.code === 'BRIGHTDESK_RELEASE_MANIFEST_INVALID');
});

test('rejects a changed manifest byte before any package metadata is trusted', () => {
  const fixture = signedFixture();
  assert.throws(() => verifyBrightdeskReleaseManifest({
    manifestBytes: Buffer.from(fixture.manifestBytes.toString('utf8') + '\n'),
    signatureBytes: fixture.signatureBytes,
    trustedKeys: fixture.trustedKeys
  }), error => error.code === 'RELEASE_SIGNATURE_INVALID');
});

test('rejects a correctly signed manifest with a missing product repository', () => {
  const manifest = makeManifest();
  manifest.repositories.pop();
  const fixture = signedFixture(manifest);
  assert.throws(() => verifyBrightdeskReleaseManifest({
    manifestBytes: fixture.manifestBytes,
    signatureBytes: fixture.signatureBytes,
    trustedKeys: fixture.trustedKeys
  }), error => error.code === 'BRIGHTDESK_RELEASE_MANIFEST_INVALID');
});

test('rejects an extra product or any unknown repository', () => {
  const manifest = makeManifest();
  manifest.repositories[0].name = 'Brightdesk-Outlook';
  const fixture = signedFixture(manifest);
  assert.throws(() => verifyBrightdeskReleaseManifest({
    manifestBytes: fixture.manifestBytes,
    signatureBytes: fixture.signatureBytes,
    trustedKeys: fixture.trustedKeys
  }), error => error.code === 'BRIGHTDESK_RELEASE_MANIFEST_INVALID');
});

test('rejects package records with the wrong source repository or commit provenance', () => {
  for (const change of [
    manifest => { manifest.repositories[1].buildSource.repository = 'conz20/Brightdesk-suite'; },
    manifest => { manifest.repositories[1].buildSource.commit = 'not-a-commit'; },
    manifest => { manifest.repositories[1].version = '0.2.0'; }
  ]) {
    const manifest = makeManifest();
    change(manifest);
    const fixture = signedFixture(manifest);
    assert.throws(() => verifyBrightdeskReleaseManifest({
      manifestBytes: fixture.manifestBytes,
      signatureBytes: fixture.signatureBytes,
      trustedKeys: fixture.trustedKeys
    }), error => error.code === 'BRIGHTDESK_RELEASE_MANIFEST_INVALID');
  }
});

test('rejects incomplete, duplicated, unsafe or incorrectly hashed artifact records', () => {
  const changes = [
    manifest => { manifest.repositories[0].artifacts.pop(); },
    manifest => { manifest.repositories[0].artifacts[2].format = 'dmg'; },
    manifest => { manifest.repositories[0].artifacts[0].file = '../escape.exe'; },
    manifest => { manifest.repositories[0].artifacts[0].sizeBytes = 0; },
    manifest => { manifest.repositories[0].artifacts[0].sha256 = 'not-a-hash'; }
  ];
  for (const change of changes) {
    const manifest = makeManifest();
    change(manifest);
    const fixture = signedFixture(manifest);
    assert.throws(() => verifyBrightdeskReleaseManifest({
      manifestBytes: fixture.manifestBytes,
      signatureBytes: fixture.signatureBytes,
      trustedKeys: fixture.trustedKeys
    }), error => error.code === 'BRIGHTDESK_RELEASE_MANIFEST_INVALID');
  }
});

test('rejects missing, malformed or inconsistent signed minimum OS versions', () => {
  const changes = [
    manifest => { delete manifest.repositories[0].artifacts[0].minimumOsVersion; },
    manifest => { manifest.repositories[0].artifacts[0].minimumOsVersion = ''; },
    manifest => { manifest.repositories[0].artifacts[0].minimumOsVersion = 'Windows 10'; },
    manifest => { manifest.repositories[0].artifacts[0].minimumOsVersion = '01.0'; },
    manifest => { manifest.repositories[0].artifacts[0].minimumOsVersion = '10.0.0.0.1'; },
    manifest => { manifest.repositories[1].artifacts[0].minimumOsVersion = '10.0.19045.1'; }
  ];
  for (const change of changes) {
    const manifest = makeManifest();
    change(manifest);
    const fixture = signedFixture(manifest);
    assert.throws(() => verifyBrightdeskReleaseManifest({
      manifestBytes: fixture.manifestBytes,
      signatureBytes: fixture.signatureBytes,
      trustedKeys: fixture.trustedKeys
    }), error => error.code === 'BRIGHTDESK_RELEASE_MANIFEST_INVALID');
  }
});

test('compares stable versions numerically and treats invalid versions as incomparable', () => {
  assert.equal(compareStableReleaseVersions('0.10.0', '0.9.0'), 1);
  assert.equal(compareStableReleaseVersions('1.0.0', '0.99.99'), 1);
  assert.equal(compareStableReleaseVersions('0.1.0', '0.1.1'), -1);
  assert.equal(compareStableReleaseVersions('0.1.0', '0.1.0'), 0);
  assert.equal(compareStableReleaseVersions('latest', '0.1.0'), null);
});

test('constructs download URLs only for the official Brightdesk Suite release assets', () => {
  assert.equal(
    createReleaseAssetUrl('0.1.0', 'Brightdesk-Pages-0.1.0-x64.exe'),
    'https://github.com/conz20/Brightdesk-suite/releases/download/v0.1.0/Brightdesk-Pages-0.1.0-x64.exe'
  );
  assert.throws(() => createReleaseAssetUrl('../latest', 'payload.exe'), /valid stable release version/);
  assert.throws(() => createReleaseAssetUrl('0.1.0', '../payload.exe'), /safe artifact filename/);
  assert.throws(() => createReleaseAssetUrl('0.1.0', 'payload.dll'), /unsupported extension/);
});
