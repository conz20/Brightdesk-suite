'use strict';

const {
  verifyBrightdeskReleaseManifest,
  compareStableReleaseVersions,
  createReleaseAssetUrl
} = require('./release-manifest-trust');

const APPROVED_PRODUCT_RELEASE_TARGETS = Object.freeze({
  pages: 'Brightdesk-Pages',
  sheets: 'Brightdesk-Sheets',
  slides: 'Brightdesk-Decks',
  notes: 'Brightdesk-Notes',
  database: 'Brightdesk-Database',
  forms: 'Brightdesk-Forms',
  lists: 'Brightdesk-Lists',
  planner: 'Brightdesk-Planner',
  todo: 'Brightdesk-To-Do',
  loop: 'Brightdesk-Workspace'
});

function resolveInstallerPlatform(platform, architecture, requestedFormat = null) {
  if (platform === 'win32' && architecture === 'x64') {
    if (requestedFormat && requestedFormat !== 'nsis') {
      fail('The requested installer format is not available for Windows.');
    }
    return Object.freeze({ platform: 'windows-x64', format: 'nsis' });
  }
  if (platform === 'darwin' && ['x64', 'arm64'].includes(architecture)) {
    if (requestedFormat && requestedFormat !== 'pkg') {
      fail('The requested installer format is not available for macOS.');
    }
    return Object.freeze({ platform: 'macos-universal', format: 'pkg' });
  }
  if (platform === 'linux' && architecture === 'x64') {
    const format = requestedFormat || 'deb';
    if (!['deb', 'appimage'].includes(format)) {
      fail('Choose an approved Linux DEB or AppImage package.');
    }
    return Object.freeze({ platform: 'linux-x64', format });
  }
  fail('A verified Brightdesk installer is not available for this operating system and architecture.');
}

const LATEST_RELEASE_API_URL = 'https://api.github.com/repos/conz20/Brightdesk-suite/releases/latest';
const RELEASE_MANIFEST_ASSET = 'brightdesk-release-manifest.json';
const RELEASE_SIGNATURE_ASSET = 'brightdesk-release-manifest.json.sig';
const MAX_RELEASE_METADATA_BYTES = 1024 * 1024;
const MAX_MANIFEST_BYTES = 1024 * 1024;
const MAX_SIGNATURE_BYTES = 16 * 1024;
const MAX_REDIRECTS = 2;
const RELEASE_ASSET_REDIRECT_HOSTS = new Set([
  'release-assets.githubusercontent.com',
  'objects.githubusercontent.com'
]);

function fail(message) {
  throw new Error(message);
}

function isStableVersion(value) {
  return typeof value === 'string' && compareStableReleaseVersions(value, value) === 0;
}

function decodeUtf8(bytes, label) {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch (error) {
    const wrapped = new Error(label + ' is not valid UTF-8.');
    wrapped.cause = error;
    throw wrapped;
  }
}

async function readBoundedBody(response, maxBytes, label) {
  const contentLength = response.headers?.get?.('content-length');
  if (contentLength !== null && contentLength !== undefined) {
    const declared = Number(contentLength);
    if (Number.isFinite(declared) && declared > maxBytes) {
      fail(label + ' exceeds its allowed size.');
    }
  }

  if (!response.body || typeof response.body.getReader !== 'function') {
    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.length === 0 || bytes.length > maxBytes) fail(label + ' is empty or exceeds its allowed size.');
    return bytes;
  }

  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = Buffer.from(value);
      total += chunk.length;
      if (total > maxBytes) {
        try { await reader.cancel(); } catch {}
        fail(label + ' exceeds its allowed size.');
      }
      chunks.push(chunk);
    }
  } finally {
    try { reader.releaseLock(); } catch {}
  }
  if (total === 0) fail(label + ' is empty.');
  return Buffer.concat(chunks, total);
}

async function fetchBoundedBytes(fetchImpl, url, {
  initialHost,
  allowedRedirectHosts = new Set(),
  maxBytes,
  label
}) {
  let currentUrl = new URL(url);
  if (currentUrl.protocol !== 'https:' || currentUrl.hostname !== initialHost) {
    fail('The ' + label + ' URL is not on its approved HTTPS host.');
  }

  for (let redirectCount = 0; redirectCount <= MAX_REDIRECTS; redirectCount += 1) {
    const allowedHost = redirectCount === 0
      ? currentUrl.hostname === initialHost
      : allowedRedirectHosts.has(currentUrl.hostname);
    if (currentUrl.protocol !== 'https:' || !allowedHost || currentUrl.username || currentUrl.password) {
      fail('The ' + label + ' request reached an untrusted release asset redirect.');
    }

    const response = await fetchImpl(currentUrl.href, {
      method: 'GET',
      redirect: 'manual',
      cache: 'no-store',
      headers: {
        Accept: 'application/vnd.github+json, application/octet-stream',
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'Brightdesk-Office-Suite'
      },
      signal: AbortSignal.timeout(15000)
    });

    if ([301, 302, 303, 307, 308].includes(response.status)) {
      if (redirectCount === MAX_REDIRECTS) fail('The ' + label + ' request exceeded the redirect limit.');
      const location = response.headers?.get?.('location');
      if (!location) fail('The ' + label + ' redirect did not provide a destination.');
      const nextUrl = new URL(location, currentUrl);
      if (nextUrl.protocol !== 'https:' || !allowedRedirectHosts.has(nextUrl.hostname)
        || nextUrl.username || nextUrl.password) {
        fail('The ' + label + ' request reached an untrusted release asset redirect.');
      }
      currentUrl = nextUrl;
      continue;
    }

    if (!response.ok) {
      fail('The ' + label + ' request failed with HTTP ' + response.status + '.');
    }
    return readBoundedBody(response, maxBytes, label);
  }

  fail('The ' + label + ' request could not be completed safely.');
}

function findReleaseAsset(release, assetName, version) {
  if (!Array.isArray(release.assets)) fail('The official release does not contain an asset list.');
  const matches = release.assets.filter(asset => asset && asset.name === assetName);
  if (matches.length !== 1) fail('The official release must contain exactly one ' + assetName + ' asset.');

  const asset = matches[0];
  if (!Number.isSafeInteger(asset.size) || asset.size <= 0) {
    fail('The official ' + assetName + ' asset has an invalid size.');
  }
  if (typeof asset.browser_download_url !== 'string') {
    fail('The official ' + assetName + ' asset does not have a download URL.');
  }

  let assetUrl;
  try {
    assetUrl = new URL(asset.browser_download_url);
  } catch {
    fail('The official ' + assetName + ' asset URL is invalid.');
  }
  const expectedPath = '/conz20/Brightdesk-suite/releases/download/v' + version + '/' + assetName;
  if (assetUrl.protocol !== 'https:' || assetUrl.hostname !== 'github.com'
    || assetUrl.pathname !== expectedPath || assetUrl.search || assetUrl.hash
    || assetUrl.username || assetUrl.password) {
    fail('The ' + assetName + ' asset is not an official Brightdesk release asset URL.');
  }
  return asset;
}

function createReleaseCatalogueClient({
  trustedKeys,
  installedVersion,
  store,
  fetchImpl = globalThis.fetch
} = {}) {
  if (!store || typeof store.acceptVerifiedRelease !== 'function') {
    throw new TypeError('A persistent Brightdesk release catalogue store is required.');
  }
  if (typeof fetchImpl !== 'function') {
    throw new TypeError('A fetch implementation is required.');
  }

  const safeTrustedKeys = trustedKeys && typeof trustedKeys === 'object' && !Array.isArray(trustedKeys)
    ? trustedKeys
    : Object.create(null);
  let latestVerifiedRelease = null;

  async function checkForLatestRelease() {
    // A new check invalidates cached installer metadata until the fresh catalogue
    // has passed signature, schema and anti-replay policy again.
    latestVerifiedRelease = null;
    if (Object.keys(safeTrustedKeys).length === 0) {
      return Object.freeze({
        status: 'not-configured',
        accepted: false,
        reason: 'trusted-public-key-not-provisioned',
        message: 'Signed Brightdesk releases are not enabled in this build because no owner-approved public key is pinned.'
      });
    }

    if (!isStableVersion(installedVersion)) {
      fail('The installed Brightdesk version is not a supported stable version.');
    }

    const metadataBytes = await fetchBoundedBytes(fetchImpl, LATEST_RELEASE_API_URL, {
      initialHost: 'api.github.com',
      maxBytes: MAX_RELEASE_METADATA_BYTES,
      label: 'official Brightdesk release metadata'
    });
    let release;
    try {
      release = JSON.parse(decodeUtf8(metadataBytes, 'Official release metadata'));
    } catch (error) {
      if (error instanceof SyntaxError) fail('The official Brightdesk release metadata is not valid JSON.');
      throw error;
    }

    if (!release || typeof release !== 'object' || Array.isArray(release)
      || release.draft !== false || release.prerelease !== false) {
      fail('Only a published stable release can be used by the customer release catalogue.');
    }

    const tagMatch = typeof release.tag_name === 'string'
      ? /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.exec(release.tag_name)
      : null;
    if (!tagMatch) fail('The official Brightdesk release tag is not a stable semantic version.');
    const releaseVersion = tagMatch[0].slice(1);

    const manifestAsset = findReleaseAsset(release, RELEASE_MANIFEST_ASSET, releaseVersion);
    const signatureAsset = findReleaseAsset(release, RELEASE_SIGNATURE_ASSET, releaseVersion);
    if (manifestAsset.size > MAX_MANIFEST_BYTES || signatureAsset.size > MAX_SIGNATURE_BYTES) {
      fail('The signed Brightdesk release catalogue exceeds its allowed size.');
    }

    const [manifestBytes, signatureBytes] = await Promise.all([
      fetchBoundedBytes(fetchImpl, manifestAsset.browser_download_url, {
        initialHost: 'github.com',
        allowedRedirectHosts: RELEASE_ASSET_REDIRECT_HOSTS,
        maxBytes: MAX_MANIFEST_BYTES,
        label: 'signed Brightdesk release manifest'
      }),
      fetchBoundedBytes(fetchImpl, signatureAsset.browser_download_url, {
        initialHost: 'github.com',
        allowedRedirectHosts: RELEASE_ASSET_REDIRECT_HOSTS,
        maxBytes: MAX_SIGNATURE_BYTES,
        label: 'Brightdesk manifest signature'
      })
    ]);

    if (manifestBytes.length !== manifestAsset.size || signatureBytes.length !== signatureAsset.size) {
      fail('A signed Brightdesk release asset does not match its published byte size.');
    }

    const verification = verifyBrightdeskReleaseManifest({
      manifestBytes,
      signatureBytes,
      trustedKeys: safeTrustedKeys
    });
    if (verification.manifest.releaseVersion !== releaseVersion) {
      fail('The signed manifest version does not match the official release tag.');
    }

    const policy = await store.acceptVerifiedRelease({
      verification,
      installedVersion
    });
    if (!policy.accepted) {
      return Object.freeze({
        status: 'rejected',
        accepted: false,
        reason: policy.reason,
        releaseVersion,
        message: policy.reason === 'downgrade-blocked'
          ? 'The signed catalogue is older than the installed Brightdesk version and was rejected.'
          : 'The signed catalogue is older than a release already accepted on this device and was rejected.'
      });
    }

    latestVerifiedRelease = Object.freeze({
      releaseVersion,
      keyId: verification.keyId,
      manifest: verification.manifest
    });

    return Object.freeze({
      status: policy.updateAvailable ? 'update-available' : 'current',
      accepted: true,
      updateAvailable: policy.updateAvailable,
      alreadyInstalled: policy.alreadyInstalled,
      releaseVersion,
      productBuildMode: verification.productBuildMode,
      repositoryCount: verification.manifest.repositories.length,
      artifactCount: verification.artifactCount,
      products: verification.manifest.repositories.map(repository => Object.freeze({
        name: repository.name,
        applicationId: Object.keys(APPROVED_PRODUCT_RELEASE_TARGETS)
          .find(id => APPROVED_PRODUCT_RELEASE_TARGETS[id] === repository.name) || null,
        version: repository.version,
        artifacts: Object.freeze(repository.artifacts.map(artifact => Object.freeze({
          platform: artifact.platform,
          format: artifact.format,
          minimumOsVersion: artifact.minimumOsVersion
        })))
      }))
    });
  }

  function getVerifiedInstaller(applicationId, platform, architecture, requestedFormat = null) {
    if (!latestVerifiedRelease?.manifest || !latestVerifiedRelease.releaseVersion) {
      fail('Check the signed release catalogue successfully before requesting a product installer.');
    }

    const repositoryName = APPROVED_PRODUCT_RELEASE_TARGETS[applicationId];
    if (!repositoryName) fail('Only an approved Brightdesk product can be downloaded from the release catalogue.');

    const selected = resolveInstallerPlatform(platform, architecture, requestedFormat);
    const repositories = latestVerifiedRelease.manifest.repositories.filter(item => item.name === repositoryName);
    if (repositories.length !== 1) fail('The verified catalogue does not contain exactly one record for this Brightdesk product.');

    const matches = repositories[0].artifacts.filter(item =>
      item.platform === selected.platform && item.format === selected.format
    );
    if (matches.length !== 1) fail('The verified catalogue does not contain exactly one installer for this product and platform.');

    const artifact = matches[0];
    return Object.freeze({
      applicationId,
      repository: repositoryName,
      version: repositories[0].version,
      platform: artifact.platform,
      format: artifact.format,
      file: artifact.file,
      sizeBytes: artifact.sizeBytes,
      sha256: artifact.sha256,
      minimumOsVersion: artifact.minimumOsVersion,
      downloadUrl: createReleaseAssetUrl(latestVerifiedRelease.releaseVersion, artifact.file)
    });
  }

  return Object.freeze({ checkForLatestRelease, getVerifiedInstaller });
}

module.exports = {
  createReleaseCatalogueClient,
  fetchBoundedBytes,
  LATEST_RELEASE_API_URL,
  RELEASE_MANIFEST_ASSET,
  RELEASE_SIGNATURE_ASSET,
  MAX_RELEASE_METADATA_BYTES,
  MAX_MANIFEST_BYTES,
  MAX_SIGNATURE_BYTES
};
