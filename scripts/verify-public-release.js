'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { validateCompleteBrightdeskReleaseManifest, RELEASE_ASSET_REPOSITORY } = require('../src/product-release-manifest');

const MANIFEST_NAME = 'brightdesk-release-manifest.json';
const CHECKSUM_NAME = 'SHA256SUMS.txt';

function fail(message) {
  throw new TypeError('Invalid Brightdesk public release: ' + message);
}

function expectedSidecarUrl(version, fileName) {
  return 'https://github.com/' + RELEASE_ASSET_REPOSITORY + '/releases/download/v'
    + version + '/' + encodeURIComponent(fileName);
}

function verifyChecksumSidecar(manifest, checksumContent) {
  if (typeof checksumContent !== 'string') fail('the SHA-256 checksum sidecar is missing or invalid.');
  const expected = [...manifest.packages]
    .sort((left, right) => left.fileName.localeCompare(right.fileName))
    .map(item => item.sha256 + '  ' + item.fileName);
  const actual = checksumContent.replace(/\r\n/g, '\n').replace(/\n$/, '').split('\n');
  if (actual.length !== expected.length || actual.some((line, index) => line !== expected[index])) {
    fail('the SHA-256 checksum sidecar does not match the 66 package records.');
  }
  return true;
}

function validatePublishedReleaseMetadata({
  manifest,
  release,
  manifestFileSize,
  checksumFileSize,
  manifestFileSha256,
  checksumFileSha256
}) {
  const validated = validateCompleteBrightdeskReleaseManifest(manifest);
  const version = validated.packages[0].version;

  if (!release || typeof release !== 'object') fail('GitHub release metadata is missing.');
  if (release.draft !== false) fail('the release must be published, not a draft.');
  if (release.prerelease !== false) fail('the release must not be a prerelease.');
  if (release.tag_name !== 'v' + version) fail('the release tag must match the package version.');
  if (!Array.isArray(release.assets) || release.assets.length !== 68) {
    fail('the release must contain the exact 68 public release assets.');
  }
  if (!Number.isSafeInteger(manifestFileSize) || manifestFileSize <= 0
    || !Number.isSafeInteger(checksumFileSize) || checksumFileSize <= 0) {
    fail('the manifest and checksum sidecar sizes must be non-zero.');
  }

  const assetsByName = new Map();
  for (const asset of release.assets) {
    if (!asset || typeof asset.name !== 'string' || assetsByName.has(asset.name)) {
      fail('the release contains a missing or duplicate asset name.');
    }
    assetsByName.set(asset.name, asset);
  }

  const expectedNames = new Set(validated.packages.map(item => item.fileName));
  expectedNames.add(MANIFEST_NAME);
  expectedNames.add(CHECKSUM_NAME);
  if (assetsByName.size !== expectedNames.size
    || [...expectedNames].some(name => !assetsByName.has(name))
    || [...assetsByName.keys()].some(name => !expectedNames.has(name))) {
    fail('the release must contain the exact 68 public release assets.');
  }

  for (const item of validated.packages) {
    const asset = assetsByName.get(item.fileName);
    if (asset.size !== item.sizeBytes) {
      fail(item.fileName + ' asset size does not match the manifest.');
    }
    if (asset.browser_download_url !== item.downloadUrl) {
      fail(item.fileName + ' public download URL does not match the manifest.');
    }
    if (typeof asset.digest !== 'string' || asset.digest !== 'sha256:' + item.sha256) {
      fail(item.fileName + ' public asset digest does not match the manifest.');
    }
  }

  const sidecars = [
    { name: MANIFEST_NAME, size: manifestFileSize, sha256: manifestFileSha256 },
    { name: CHECKSUM_NAME, size: checksumFileSize, sha256: checksumFileSha256 }
  ];
  for (const sidecar of sidecars) {
    const asset = assetsByName.get(sidecar.name);
    if (asset.size !== sidecar.size) {
      fail(sidecar.name + ' asset size does not match the local verified sidecar.');
    }
    if (typeof sidecar.sha256 !== 'string' || !/^[a-f0-9]{64}$/i.test(sidecar.sha256)) {
      fail(sidecar.name + ' local SHA-256 digest is missing or invalid.');
    }
    if (typeof asset.digest !== 'string' || asset.digest !== 'sha256:' + sidecar.sha256.toLowerCase()) {
      fail(sidecar.name + ' public asset digest does not match the local verified sidecar.');
    }
    if (asset.browser_download_url !== expectedSidecarUrl(version, sidecar.name)) {
      fail(sidecar.name + ' public download URL does not match the approved Suite release location.');
    }
  }

  return {
    version,
    packageCount: validated.packages.length,
    assetCount: release.assets.length
  };
}

async function fetchReleaseMetadata(version, token, fetchImpl = fetch) {
  if (typeof token !== 'string' || token.trim() === '') {
    throw new Error('A GitHub token is required to read the published Brightdesk Suite release metadata.');
  }
  const url = 'https://api.github.com/repos/' + RELEASE_ASSET_REPOSITORY
    + '/releases/tags/v' + encodeURIComponent(version);
  const response = await fetchImpl(url, {
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: 'Bearer ' + token,
      'X-GitHub-Api-Version': '2022-11-28'
    }
  });
  if (!response.ok) throw new Error('GitHub release metadata lookup failed with HTTP ' + response.status + '.');
  return response.json();
}

async function verifyPublicDownloads(release, fetchImpl = fetch) {
  for (const asset of release.assets) {
    const response = await fetchImpl(asset.browser_download_url, { method: 'HEAD', redirect: 'follow' });
    if (!response.ok) {
      throw new Error('A published Brightdesk release asset is not publicly downloadable: ' + asset.name + ' (HTTP ' + response.status + ').');
    }
    const contentLength = response.headers.get('content-length');
    if (contentLength !== null && Number(contentLength) !== asset.size) {
      throw new Error('A public Brightdesk release asset has a different download size: ' + asset.name + '.');
    }
  }
}

async function main() {
  const directory = path.resolve(process.argv[2] || 'release/output');
  const manifestPath = path.join(directory, MANIFEST_NAME);
  const checksumPath = path.join(directory, CHECKSUM_NAME);
  const manifestContent = fs.readFileSync(manifestPath, 'utf8');
  const checksumContent = fs.readFileSync(checksumPath, 'utf8');
  const manifest = JSON.parse(manifestContent);
  verifyChecksumSidecar(manifest, checksumContent);

  const version = manifest.packages?.[0]?.version;
  const release = await fetchReleaseMetadata(version, process.env.GITHUB_TOKEN);
  const manifestFileSha256 = require('node:crypto').createHash('sha256').update(manifestContent).digest('hex');
  const checksumFileSha256 = require('node:crypto').createHash('sha256').update(checksumContent).digest('hex');
  const result = validatePublishedReleaseMetadata({
    manifest,
    release,
    manifestFileSize: Buffer.byteLength(manifestContent),
    checksumFileSize: Buffer.byteLength(checksumContent),
    manifestFileSha256,
    checksumFileSha256
  });
  await verifyPublicDownloads(release);

  const summary = [
    '## Brightdesk public release verification',
    '',
    '- Release version: ' + result.version,
    '- Package installers verified: ' + result.packageCount + ' of 66',
    '- Public release assets checked: ' + result.assetCount + ' of 68',
    '- SHA-256 sidecar matches all 66 package records.',
    '- GitHub release metadata sizes and asset digests match the verified manifest.',
    '- All public release asset URLs responded successfully to HEAD requests.'
  ].join('\n') + '\n';
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
  process.stdout.write('Verified the public Brightdesk ' + result.version + ' release and all 68 assets.\n');
}

if (require.main === module) {
  main().catch(error => {
    const message = error instanceof Error ? error.message : 'Unknown public release verification error.';
    process.stderr.write('::error title=Brightdesk public release verification failed::' + message + '\n');
    process.exitCode = 1;
  });
}

module.exports = {
  MANIFEST_NAME,
  CHECKSUM_NAME,
  verifyChecksumSidecar,
  validatePublishedReleaseMetadata,
  fetchReleaseMetadata,
  verifyPublicDownloads
};
