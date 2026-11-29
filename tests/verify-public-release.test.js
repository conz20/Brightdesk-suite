'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  PRODUCT_REPOSITORIES,
  RELEASE_ASSET_REPOSITORY
} = require('../src/product-release-manifest');
const {
  validatePublishedReleaseMetadata,
  verifyChecksumSidecar
} = require('../scripts/verify-public-release');

const VERSION = '0.1.0';
const DIGEST = 'a'.repeat(64);
const FORMATS = [
  { platform: 'windows', architecture: 'x64', format: 'nsis-exe', extension: '.exe' },
  { platform: 'macos', architecture: 'universal', format: 'dmg', extension: '.dmg' },
  { platform: 'macos', architecture: 'universal', format: 'pkg', extension: '.pkg' },
  { platform: 'macos', architecture: 'universal', format: 'zip', extension: '.zip' },
  { platform: 'linux', architecture: 'x64', format: 'AppImage', extension: '.AppImage' },
  { platform: 'linux', architecture: 'x64', format: 'deb', extension: '.deb' }
];

function createPublishedFixture() {
  const products = [
    ...Object.entries(PRODUCT_REPOSITORIES).map(([productId, sourceRepository]) => ({
      productId, sourceRepository
    })),
    { productId: 'suite', sourceRepository: RELEASE_ASSET_REPOSITORY }
  ];
  const packages = products.flatMap((product, index) => FORMATS.map(format => {
    const baseName = product.productId === 'suite'
      ? 'Brightdesk-Office-Suite'
      : product.sourceRepository.split('/')[1];
    const fileName = baseName + '-' + VERSION + '-' + format.architecture + format.extension;
    return {
      ...product,
      version: VERSION,
      sourceCommit: (index + 1).toString(16).padStart(40, '0'),
      buildWorkflowRunUrl: 'https://github.com/' + RELEASE_ASSET_REPOSITORY + '/actions/runs/123456',
      ...format,
      fileName,
      downloadUrl: 'https://github.com/' + RELEASE_ASSET_REPOSITORY + '/releases/download/v'
        + VERSION + '/' + encodeURIComponent(fileName),
      sizeBytes: 4096 + index,
      sha256: (index + 1).toString(16).padStart(64, '0')
    };
  }));

  const manifest = { schemaVersion: 1, packages };
  const manifestFileSize = 12000;
  const checksumFileSize = 7000;
  const manifestFileSha256 = 'b'.repeat(64);
  const checksumFileSha256 = 'c'.repeat(64);
  const assets = packages.map(item => ({
    name: item.fileName,
    size: item.sizeBytes,
    browser_download_url: item.downloadUrl,
    digest: 'sha256:' + item.sha256
  }));
  assets.push({
    name: 'brightdesk-release-manifest.json',
    size: manifestFileSize,
    browser_download_url: 'https://github.com/' + RELEASE_ASSET_REPOSITORY + '/releases/download/v' + VERSION + '/brightdesk-release-manifest.json',
    digest: 'sha256:' + manifestFileSha256
  });
  assets.push({
    name: 'SHA256SUMS.txt',
    size: checksumFileSize,
    browser_download_url: 'https://github.com/' + RELEASE_ASSET_REPOSITORY + '/releases/download/v' + VERSION + '/SHA256SUMS.txt',
    digest: 'sha256:' + checksumFileSha256
  });

  const release = {
    tag_name: 'v' + VERSION,
    draft: false,
    prerelease: false,
    assets
  };

  return { manifest, release, manifestFileSize, checksumFileSize, manifestFileSha256, checksumFileSha256 };
}

test('accepts a public release with all 66 packages and both integrity sidecars', () => {
  const fixture = createPublishedFixture();
  const result = validatePublishedReleaseMetadata(fixture);
  assert.equal(result.packageCount, 66);
  assert.equal(result.assetCount, 68);
});

test('validates the complete SHA-256 checksum sidecar content', () => {
  const fixture = createPublishedFixture();
  const checksum = fixture.manifest.packages
    .slice()
    .sort((left, right) => left.fileName.localeCompare(right.fileName))
    .map(item => item.sha256 + '  ' + item.fileName)
    .join('\\n') + '\\n';

  assert.equal(verifyChecksumSidecar(fixture.manifest, checksum), true);
  assert.throws(
    () => verifyChecksumSidecar(fixture.manifest, checksum.replace(fixture.manifest.packages[0].sha256, 'f'.repeat(64))),
    /does not match the 66 package records/
  );
});

test('rejects a missing, duplicated or unexpected public release asset', () => {
  const missing = createPublishedFixture();
  missing.release.assets.pop();
  assert.throws(() => validatePublishedReleaseMetadata(missing), /exact 68 public release assets/);

  const duplicate = createPublishedFixture();
  duplicate.release.assets.push(duplicate.release.assets[0]);
  assert.throws(() => validatePublishedReleaseMetadata(duplicate), /exact 68 public release assets/);
});

test('rejects an asset with the wrong URL, size or digest', () => {
  const wrongUrl = createPublishedFixture();
  wrongUrl.release.assets[0].browser_download_url = 'https://example.com/not-the-release';
  assert.throws(() => validatePublishedReleaseMetadata(wrongUrl), /does not match the manifest/);

  const wrongSize = createPublishedFixture();
  wrongSize.release.assets[0].size += 1;
  assert.throws(() => validatePublishedReleaseMetadata(wrongSize), /size does not match/);

  const wrongDigest = createPublishedFixture();
  wrongDigest.release.assets[0].digest = 'sha256:' + 'f'.repeat(64);
  assert.throws(() => validatePublishedReleaseMetadata(wrongDigest), /digest does not match/);

  const wrongManifestDigest = createPublishedFixture();
  wrongManifestDigest.release.assets.find(asset => asset.name === 'brightdesk-release-manifest.json').digest = 'sha256:' + 'f'.repeat(64);
  assert.throws(() => validatePublishedReleaseMetadata(wrongManifestDigest), /public asset digest does not match the local verified sidecar/);
});

test('rejects draft, prerelease and mismatched tag states', () => {
  const draft = createPublishedFixture();
  draft.release.draft = true;
  assert.throws(() => validatePublishedReleaseMetadata(draft), /must be published, not a draft/);

  const prerelease = createPublishedFixture();
  prerelease.release.prerelease = true;
  assert.throws(() => validatePublishedReleaseMetadata(prerelease), /must not be a prerelease/);

  const wrongTag = createPublishedFixture();
  wrongTag.release.tag_name = 'v0.2.0';
  assert.throws(() => validatePublishedReleaseMetadata(wrongTag), /tag must match the package version/);
});
