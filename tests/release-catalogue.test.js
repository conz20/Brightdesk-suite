'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const {
  PRODUCT_IDS,
  REQUIRED_ARTIFACTS,
  canonicalizeCataloguePayload,
  validateCatalogue,
  verifySignedCatalogue,
  verifyArtifactFile,
  selectReleaseArtifact,
  isUpgradeAvailable
} = require('../src/release-catalogue');

const productSlugs = {
  suite: 'Office-Suite',
  pages: 'Pages',
  sheets: 'Sheets',
  slides: 'Decks',
  notes: 'Notes',
  database: 'Database',
  forms: 'Forms',
  lists: 'Lists',
  planner: 'Planner',
  todo: 'To-Do',
  loop: 'Workspace'
};

function createCatalogue() {
  const releases = PRODUCT_IDS.map(productId => {
    const version = '0.1.0';
    const slug = productSlugs[productId];
    const artifacts = REQUIRED_ARTIFACTS.map(target => {
      const fileArchitecture = target.platform === 'linux'
        ? target.format === 'AppImage' ? 'x86_64' : 'amd64'
        : target.architecture;
      const fileName = target.platform === 'linux' && !(productId === 'suite' && target.format === 'AppImage')
        ? `brightdesk-${slug.toLowerCase()}-${version}-${fileArchitecture}.${target.format}`
        : `Brightdesk-${slug}-${version}-${fileArchitecture}.${target.format}`;
      return {
        platform: target.platform,
        architecture: target.architecture,
        format: target.format,
        fileName,
        downloadUrl: `https://github.com/conz20/Brightdesk-suite/releases/download/v${version}/${encodeURIComponent(fileName)}`,
        bytes: 1024,
        sha256: 'c'.repeat(64),
        minimumOsVersion: target.platform === 'windows' ? '10.0' : target.platform === 'macos' ? '13.0' : 'ubuntu-22.04'
      };
    });
    return {
      productId,
      version,
      sourceCommit: 'a'.repeat(40),
      dependencyLockSha256: 'b'.repeat(64),
      artifacts
    };
  });
  return {
    schemaVersion: 1,
    generatedAt: '2026-12-12T00:00:00.000Z',
    channel: 'stable',
    releases
  };
}

function signCatalogue(payload, privateKey) {
  const signature = crypto.sign(
    null,
    Buffer.from(canonicalizeCataloguePayload(payload)),
    privateKey
  ).toString('base64');
  return { payload, signature };
}

test('catalogue canonicalization ignores object-key insertion order but preserves array order', () => {
  const first = { z: 1, a: { y: 2, b: 3 }, list: ['one', 'two'] };
  const reordered = { list: ['one', 'two'], a: { b: 3, y: 2 }, z: 1 };
  const changedArray = { list: ['two', 'one'], z: 1, a: { y: 2, b: 3 } };

  assert.equal(canonicalizeCataloguePayload(first), canonicalizeCataloguePayload(reordered));
  assert.notEqual(canonicalizeCataloguePayload(first), canonicalizeCataloguePayload(changedArray));
});

test('the release catalogue covers the Suite and exactly ten approved products', () => {
  const payload = createCatalogue();
  const result = validateCatalogue(payload);

  assert.deepEqual(PRODUCT_IDS, [
    'suite', 'pages', 'sheets', 'slides', 'notes', 'database',
    'forms', 'lists', 'planner', 'todo', 'loop'
  ]);
  assert.equal(result.productCount, 11);
  assert.equal(result.artifactCount, 66);
  assert.equal(result.channel, 'stable');
});

test('the Suite Linux AppImage follows the Suite-specific builder filename', () => {
  const release = createCatalogue().releases.find(item => item.productId === 'suite');
  const appImage = release.artifacts.find(item => item.platform === 'linux' && item.format === 'AppImage');
  const deb = release.artifacts.find(item => item.platform === 'linux' && item.format === 'deb');

  assert.equal(appImage.fileName, 'Brightdesk-Office-Suite-0.1.0-x86_64.AppImage');
  assert.equal(deb.fileName, 'brightdesk-office-suite-0.1.0-amd64.deb');
  assert.doesNotThrow(() => validateCatalogue(createCatalogue()));
});

test('each product has exactly the six approved platform packages', () => {
  const payload = createCatalogue();
  for (const release of payload.releases) {
    assert.equal(release.artifacts.length, 6);
    assert.deepEqual(
      release.artifacts.map(item => `${item.platform}:${item.architecture}:${item.format}`).sort(),
      REQUIRED_ARTIFACTS.map(item => `${item.platform}:${item.architecture}:${item.format}`).sort()
    );
  }
});

test('a valid Ed25519-signed catalogue is accepted', () => {
  const payload = createCatalogue();
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const envelope = signCatalogue(payload, privateKey);

  assert.deepEqual(verifySignedCatalogue(envelope, publicKey), payload);
});

test('a verified catalogue is detached from its input and frozen against mutation', () => {
  const payload = createCatalogue();
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const envelope = signCatalogue(payload, privateKey);
  const verified = verifySignedCatalogue(envelope, publicKey);

  envelope.payload.releases[0].version = '9.9.9';
  assert.equal(verified.releases[0].version, '0.1.0');
  assert.equal(Object.isFrozen(verified), true);
  assert.equal(Object.isFrozen(verified.releases[0]), true);
  assert.equal(Object.isFrozen(verified.releases[0].artifacts), true);
});

test('a changed catalogue is rejected when its signature no longer matches', () => {
  const payload = createCatalogue();
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const envelope = signCatalogue(payload, privateKey);
  envelope.payload.releases[0].sourceCommit = 'd'.repeat(40);

  assert.throws(() => verifySignedCatalogue(envelope, publicKey), /signature verification failed/i);
});

test('an absent trusted public key never falls back to accepting an unsigned catalogue', () => {
  const payload = createCatalogue();
  const { privateKey } = crypto.generateKeyPairSync('ed25519');
  const envelope = signCatalogue(payload, privateKey);

  assert.throws(() => verifySignedCatalogue(envelope), /trusted Ed25519 public key is required/i);
});

test('the catalogue rejects missing products rather than publishing a partial suite', () => {
  const payload = createCatalogue();
  payload.releases.pop();

  assert.throws(() => validateCatalogue(payload), /exactly the 11 approved release targets/i);
});

test('the catalogue rejects duplicate products and duplicate artifacts', () => {
  const duplicateProduct = createCatalogue();
  duplicateProduct.releases[1] = structuredClone(duplicateProduct.releases[0]);
  assert.throws(() => validateCatalogue(duplicateProduct), /duplicate product release/i);

  const duplicateArtifact = createCatalogue();
  duplicateArtifact.releases[0].artifacts[1] = structuredClone(duplicateArtifact.releases[0].artifacts[0]);
  assert.throws(() => validateCatalogue(duplicateArtifact), /duplicate platform artifact/i);
});

test('the catalogue rejects prerelease channels and prerelease versions', () => {
  const wrongChannel = createCatalogue();
  wrongChannel.channel = 'preview';
  assert.throws(() => validateCatalogue(wrongChannel), /stable channel only/i);

  const prerelease = createCatalogue();
  prerelease.releases[0].version = '0.2.0-beta.1';
  for (const artifact of prerelease.releases[0].artifacts) {
    artifact.downloadUrl = artifact.downloadUrl.replace('/v0.1.0/', '/v0.2.0-beta.1/');
    artifact.fileName = artifact.fileName.replace('0.1.0', '0.2.0-beta.1');
    artifact.downloadUrl = `https://github.com/conz20/Brightdesk-suite/releases/download/v0.2.0-beta.1/${encodeURIComponent(artifact.fileName)}`;
  }
  assert.throws(() => validateCatalogue(prerelease), /stable semantic version/i);
});

test('each artifact filename must identify its own product, version and target', () => {
  const payload = createCatalogue();
  const artifact = payload.releases.find(item => item.productId === 'pages').artifacts[0];
  artifact.fileName = 'Brightdesk-Sheets-0.1.0-x64.exe';
  artifact.downloadUrl = `https://github.com/conz20/Brightdesk-suite/releases/download/v0.1.0/${encodeURIComponent(artifact.fileName)}`;

  assert.throws(() => validateCatalogue(payload), /file name does not match its product and platform target/i);
});

test('the catalogue accepts only official HTTPS Brightdesk GitHub release assets', () => {
  for (const url of [
    'http://github.com/conz20/Brightdesk-suite/releases/download/v0.1.0/file.exe',
    'https://example.com/conz20/Brightdesk-suite/releases/download/v0.1.0/file.exe',
    'https://github.com/someone-else/Brightdesk-suite/releases/download/v0.1.0/file.exe'
  ]) {
    const payload = createCatalogue();
    payload.releases[0].artifacts[0].downloadUrl = url;
    assert.throws(() => validateCatalogue(payload), /official Brightdesk GitHub release URL/i);
  }
});

test('the catalogue rejects unsafe file names, invalid sizes and malformed checksums', () => {
  const badName = createCatalogue();
  badName.releases[0].artifacts[0].fileName = '../installer.exe';
  assert.throws(() => validateCatalogue(badName), /safe file name/i);

  const badSize = createCatalogue();
  badSize.releases[0].artifacts[0].bytes = 0;
  assert.throws(() => validateCatalogue(badSize), /positive safe integer/i);

  const badHash = createCatalogue();
  badHash.releases[0].artifacts[0].sha256 = 'not-a-checksum';
  assert.throws(() => validateCatalogue(badHash), /SHA-256 checksum/i);
});

test('the platform resolver chooses the native package for the current operating system and architecture', () => {
  const release = createCatalogue().releases.find(item => item.productId === 'pages');

  assert.equal(selectReleaseArtifact(release, { platform: 'win32', architecture: 'x64' }).format, 'exe');
  assert.equal(selectReleaseArtifact(release, { platform: 'darwin', architecture: 'arm64' }).format, 'dmg');
  assert.equal(selectReleaseArtifact(release, { platform: 'linux', architecture: 'x64' }).format, 'AppImage');
  assert.equal(selectReleaseArtifact(release, { platform: 'linux', architecture: 'x64', format: 'deb' }).format, 'deb');
});

test('the platform resolver refuses unsupported processor and operating system combinations', () => {
  const release = createCatalogue().releases[0];
  assert.throws(() => selectReleaseArtifact(release, { platform: 'win32', architecture: 'arm64' }), /not published for windows arm64/i);
  assert.throws(() => selectReleaseArtifact(release, { platform: 'freebsd', architecture: 'x64' }), /unsupported operating system/i);
});

test('update comparison allows only a newer stable version and never a downgrade', () => {
  assert.equal(isUpgradeAvailable('0.1.0', '0.1.1'), true);
  assert.equal(isUpgradeAvailable('0.1.0', '1.0.0'), true);
  assert.equal(isUpgradeAvailable('0.1.0', '0.1.0'), false);
  assert.equal(isUpgradeAvailable('0.2.0', '0.1.9'), false);
  assert.throws(() => isUpgradeAvailable('0.1.0', '0.2.0-beta.1'), /stable semantic version/i);
});

test('downloaded packages are accepted only when both byte size and SHA-256 match', async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'brightdesk-catalogue-'));
  const file = path.join(directory, 'installer.exe');
  const bytes = Buffer.from('Brightdesk verified package fixture');
  const artifact = {
    bytes: bytes.length,
    sha256: crypto.createHash('sha256').update(bytes).digest('hex')
  };

  try {
    await fs.writeFile(file, bytes);
    assert.deepEqual(await verifyArtifactFile(file, artifact), {
      verified: true,
      bytes: bytes.length,
      sha256: artifact.sha256
    });
    const tampered = Buffer.from(bytes);
    tampered[0] ^= 1;
    await fs.writeFile(file, tampered);
    await assert.rejects(() => verifyArtifactFile(file, artifact), /SHA-256 checksum mismatch/i);

    await fs.writeFile(file, Buffer.from('short'));
    await assert.rejects(() => verifyArtifactFile(file, artifact), /file size mismatch/i);
  } finally {
    await fs.rm(directory, { recursive: true, force: true });
  }
});
