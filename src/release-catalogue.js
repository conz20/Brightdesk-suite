'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const PRODUCT_IDS = Object.freeze([
  'suite', 'pages', 'sheets', 'slides', 'notes', 'database',
  'forms', 'lists', 'planner', 'todo', 'loop'
]);

const REQUIRED_ARTIFACTS = Object.freeze([
  Object.freeze({ platform: 'windows', architecture: 'x64', format: 'exe' }),
  Object.freeze({ platform: 'macos', architecture: 'universal', format: 'dmg' }),
  Object.freeze({ platform: 'macos', architecture: 'universal', format: 'pkg' }),
  Object.freeze({ platform: 'macos', architecture: 'universal', format: 'zip' }),
  Object.freeze({ platform: 'linux', architecture: 'x64', format: 'AppImage' }),
  Object.freeze({ platform: 'linux', architecture: 'x64', format: 'deb' })
]);

const PRODUCT_FILE_SLUGS = Object.freeze({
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
});

const TARGETS = Object.freeze({
  win32: Object.freeze({ platform: 'windows', architecture: 'x64', defaultFormat: 'exe' }),
  darwin: Object.freeze({ platform: 'macos', architecture: 'universal', defaultFormat: 'dmg' }),
  linux: Object.freeze({ platform: 'linux', architecture: 'x64', defaultFormat: 'AppImage' })
});

const CATALOGUE_KEYS = Object.freeze(['schemaVersion', 'generatedAt', 'channel', 'releases']);
const RELEASE_KEYS = Object.freeze(['productId', 'version', 'sourceCommit', 'dependencyLockSha256', 'artifacts']);
const ARTIFACT_KEYS = Object.freeze([
  'platform', 'architecture', 'format', 'fileName', 'downloadUrl',
  'bytes', 'sha256', 'minimumOsVersion'
]);
const OFFICIAL_RELEASE_PREFIX = '/conz20/Brightdesk-suite/releases/download/';

function isPlainObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function assertExactKeys(value, expectedKeys, description) {
  if (!isPlainObject(value)) throw new Error(`The ${description} must be a plain JSON object.`);
  const actual = Object.keys(value).sort();
  const expected = [...expectedKeys].sort();
  if (actual.length !== expected.length || actual.some((key, index) => key !== expected[index])) {
    throw new Error(`The ${description} has missing or unsupported fields.`);
  }
}

function canonicalValue(value) {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return value;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error('Catalogue signing data must contain only finite JSON numbers.');
    return value;
  }
  if (Array.isArray(value)) return value.map(canonicalValue);
  if (!isPlainObject(value)) throw new Error('Catalogue signing data must contain only plain JSON values.');
  return Object.fromEntries(
    Object.keys(value).sort().map(key => [key, canonicalValue(value[key])])
  );
}

function canonicalizeCataloguePayload(payload) {
  return JSON.stringify(canonicalValue(payload));
}

function deepFreeze(value) {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value;
  Object.values(value).forEach(deepFreeze);
  return Object.freeze(value);
}

function parseStableVersion(version, label = 'version') {
  if (typeof version !== 'string' || !/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version)) {
    throw new Error(`A stable semantic version is required for ${label}; prerelease versions are not accepted.`);
  }
  const parts = version.split('.').map(Number);
  if (parts.some(part => !Number.isSafeInteger(part))) {
    throw new Error(`The ${label} contains a version component that is too large.`);
  }
  return parts;
}

function validateOfficialDownloadUrl(downloadUrl, version, fileName) {
  let url;
  try {
    url = new URL(downloadUrl);
  } catch {
    throw new Error('Every package must use an official Brightdesk GitHub release URL.');
  }

  const expectedPath = `${OFFICIAL_RELEASE_PREFIX}v${version}/${encodeURIComponent(fileName)}`;
  if (
    url.protocol !== 'https:'
    || url.hostname !== 'github.com'
    || url.port
    || url.username
    || url.password
    || url.search
    || url.hash
    || url.pathname !== expectedPath
  ) {
    throw new Error('Every package must use an official Brightdesk GitHub release URL.');
  }
}

function validateArtifact(artifact, productId, releaseVersion, seenArtifacts, seenUrls) {
  assertExactKeys(artifact, ARTIFACT_KEYS, 'release artifact');

  const requiredTarget = REQUIRED_ARTIFACTS.find(target =>
    target.platform === artifact.platform
    && target.architecture === artifact.architecture
    && target.format === artifact.format
  );
  if (!requiredTarget) {
    throw new Error('The release catalogue contains an unsupported operating-system, architecture or package format.');
  }

  if (
    typeof artifact.fileName !== 'string'
    || !/^[A-Za-z0-9][A-Za-z0-9._+-]{0,200}$/.test(artifact.fileName)
    || artifact.fileName === '.'
    || artifact.fileName === '..'
    || path.basename(artifact.fileName) !== artifact.fileName
  ) {
    throw new Error('Every package must have a safe file name.');
  }

  const slug = PRODUCT_FILE_SLUGS[productId];
  const prefix = artifact.platform === 'linux' ? `brightdesk-${slug.toLowerCase()}` : `Brightdesk-${slug}`;
  const fileArchitecture = artifact.platform === 'linux'
    ? artifact.format === 'AppImage' ? 'x86_64' : 'amd64'
    : artifact.architecture;
  const expectedFileName = productId === 'suite' && artifact.platform === 'linux' && artifact.format === 'AppImage'
    ? `Brightdesk-${slug}-${releaseVersion}-${fileArchitecture}.AppImage`
    : `${prefix}-${releaseVersion}-${fileArchitecture}.${artifact.format}`;
  if (artifact.fileName !== expectedFileName) {
    throw new Error('The package file name does not match its product and platform target.');
  }

  if (!Number.isSafeInteger(artifact.bytes) || artifact.bytes <= 0) {
    throw new Error('Every package must declare a positive safe integer byte size.');
  }
  if (typeof artifact.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(artifact.sha256)) {
    throw new Error('Every package must declare a valid lowercase SHA-256 checksum.');
  }
  if (typeof artifact.minimumOsVersion !== 'string' || artifact.minimumOsVersion.trim().length === 0 || artifact.minimumOsVersion.length > 80) {
    throw new Error('Every package must declare its minimum supported operating-system version.');
  }

  if (typeof artifact.downloadUrl !== 'string') {
    throw new Error('Every package must use an official Brightdesk GitHub release URL.');
  }
  validateOfficialDownloadUrl(artifact.downloadUrl, releaseVersion, artifact.fileName);

  const identity = `${artifact.platform}:${artifact.architecture}:${artifact.format}`;
  if (seenArtifacts.has(identity)) throw new Error('The release catalogue contains a duplicate platform artifact.');
  seenArtifacts.add(identity);

  if (seenUrls.has(artifact.downloadUrl)) throw new Error('The release catalogue contains a duplicate package URL.');
  seenUrls.add(artifact.downloadUrl);
}

function validateCatalogue(payload) {
  assertExactKeys(payload, CATALOGUE_KEYS, 'release catalogue');

  if (payload.schemaVersion !== 1) throw new Error('Unsupported Brightdesk release catalogue schema version.');
  if (payload.channel !== 'stable') throw new Error('The Brightdesk release catalogue supports the stable channel only.');

  if (
    typeof payload.generatedAt !== 'string'
    || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(payload.generatedAt)
    || Number.isNaN(Date.parse(payload.generatedAt))
    || new Date(payload.generatedAt).toISOString() !== payload.generatedAt
  ) {
    throw new Error('The release catalogue must have a valid UTC generation timestamp.');
  }

  if (!Array.isArray(payload.releases) || payload.releases.length !== PRODUCT_IDS.length) {
    throw new Error('The release catalogue must contain exactly the 11 approved release targets.');
  }

  const seenProducts = new Set();
  const seenUrls = new Set();
  for (const release of payload.releases) {
    assertExactKeys(release, RELEASE_KEYS, 'product release');
    if (!PRODUCT_IDS.includes(release.productId)) throw new Error('The release catalogue contains an unsupported product.');
    if (seenProducts.has(release.productId)) throw new Error('The release catalogue contains a duplicate product release.');
    seenProducts.add(release.productId);

    parseStableVersion(release.version, `${release.productId} release`);
    if (typeof release.sourceCommit !== 'string' || !/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(release.sourceCommit)) {
      throw new Error('Every product release must identify its full source commit.');
    }
    if (typeof release.dependencyLockSha256 !== 'string' || !/^[a-f0-9]{64}$/.test(release.dependencyLockSha256)) {
      throw new Error('Every product release must identify its dependency-lock SHA-256 digest.');
    }
    if (!Array.isArray(release.artifacts) || release.artifacts.length !== REQUIRED_ARTIFACTS.length) {
      throw new Error(`Brightdesk ${release.productId} must contain exactly the six approved platform packages.`);
    }

    const seenArtifacts = new Set();
    for (const artifact of release.artifacts) {
      validateArtifact(artifact, release.productId, release.version, seenArtifacts, seenUrls);
    }

    for (const expected of REQUIRED_ARTIFACTS) {
      const key = `${expected.platform}:${expected.architecture}:${expected.format}`;
      if (!seenArtifacts.has(key)) throw new Error(`Brightdesk ${release.productId} is missing the ${key} package.`);
    }
  }

  if (seenProducts.size !== PRODUCT_IDS.length || PRODUCT_IDS.some(productId => !seenProducts.has(productId))) {
    throw new Error('The release catalogue must contain exactly the 11 approved release targets.');
  }

  return Object.freeze({
    valid: true,
    channel: payload.channel,
    productCount: seenProducts.size,
    artifactCount: PRODUCT_IDS.length * REQUIRED_ARTIFACTS.length
  });
}

function verifySignedCatalogue(envelope, trustedPublicKey) {
  assertExactKeys(envelope, ['payload', 'signature'], 'signed release catalogue envelope');
  validateCatalogue(envelope.payload);

  if (!trustedPublicKey) {
    throw new Error('A trusted Ed25519 public key is required to verify the release catalogue.');
  }
  if (
    typeof envelope.signature !== 'string'
    || !/^[A-Za-z0-9+/]{86}==$/.test(envelope.signature)
  ) {
    throw new Error('The release catalogue must contain a valid base64 Ed25519 signature.');
  }

  const signature = Buffer.from(envelope.signature, 'base64');
  if (signature.length !== 64 || signature.toString('base64') !== envelope.signature) {
    throw new Error('The release catalogue must contain a valid base64 Ed25519 signature.');
  }

  let verified = false;
  try {
    verified = crypto.verify(
      null,
      Buffer.from(canonicalizeCataloguePayload(envelope.payload), 'utf8'),
      trustedPublicKey,
      signature
    );
  } catch {
    throw new Error('The trusted Ed25519 public key could not verify this release catalogue.');
  }
  if (!verified) throw new Error('Brightdesk release catalogue signature verification failed.');

  const verifiedPayload = JSON.parse(canonicalizeCataloguePayload(envelope.payload));
  return deepFreeze(verifiedPayload);
}

async function verifyArtifactFile(filePath, artifact) {
  if (
    !artifact
    || !Number.isSafeInteger(artifact.bytes)
    || artifact.bytes <= 0
    || typeof artifact.sha256 !== 'string'
    || !/^[a-f0-9]{64}$/.test(artifact.sha256)
  ) {
    throw new Error('A valid expected package size and SHA-256 checksum are required.');
  }

  const linkInfo = await fs.promises.lstat(filePath);
  if (!linkInfo.isFile() || linkInfo.isSymbolicLink()) {
    throw new Error('Downloaded Brightdesk package verification failed: the package is not a regular file.');
  }

  const flags = fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0);
  const handle = await fs.promises.open(filePath, flags);
  try {
    const fileInfo = await handle.stat();
    if (!fileInfo.isFile()) {
      throw new Error('Downloaded Brightdesk package verification failed: the package is not a regular file.');
    }
    if (fileInfo.size !== artifact.bytes) {
      throw new Error('Downloaded Brightdesk package verification failed: file size mismatch.');
    }

    const hash = crypto.createHash('sha256');
    const input = handle.createReadStream({ autoClose: false });
    for await (const chunk of input) hash.update(chunk);
    const actualSha256 = hash.digest('hex');
    if (actualSha256 !== artifact.sha256) {
      throw new Error('Downloaded Brightdesk package verification failed: SHA-256 checksum mismatch.');
    }

    return Object.freeze({
      verified: true,
      bytes: fileInfo.size,
      sha256: actualSha256
    });
  } finally {
    await handle.close();
  }
}

function selectReleaseArtifact(release, { platform, architecture, format } = {}) {
  const target = TARGETS[platform];
  if (!target) throw new Error(`Unsupported operating system: ${platform || 'unknown'}.`);
  if (
    (target.platform === 'macos' && !['x64', 'arm64'].includes(architecture))
    || (target.platform !== 'macos' && architecture !== target.architecture)
  ) {
    throw new Error(`Brightdesk packages are not published for ${target.platform} ${architecture || 'unknown'}.`);
  }

  const requestedFormat = format || target.defaultFormat;
  const artifact = release?.artifacts?.find(item =>
    item.platform === target.platform
    && item.architecture === target.architecture
    && item.format === requestedFormat
  );
  if (!artifact) {
    throw new Error(`No Brightdesk ${target.platform} ${target.architecture} ${requestedFormat} package is listed for this product.`);
  }
  return artifact;
}

function isUpgradeAvailable(currentVersion, candidateVersion) {
  const current = parseStableVersion(currentVersion, 'installed product');
  const candidate = parseStableVersion(candidateVersion, 'candidate update');

  for (let index = 0; index < 3; index += 1) {
    if (candidate[index] > current[index]) return true;
    if (candidate[index] < current[index]) return false;
  }
  return false;
}

module.exports = {
  PRODUCT_IDS,
  REQUIRED_ARTIFACTS,
  canonicalizeCataloguePayload,
  validateCatalogue,
  verifySignedCatalogue,
  verifyArtifactFile,
  selectReleaseArtifact,
  isUpgradeAvailable
};
