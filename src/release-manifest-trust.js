'use strict';

const commonLibsVerifier = require('./common-libs/release-manifest-signature.cjs');

const RELEASE_ASSET_REPOSITORY = 'conz20/Brightdesk-suite';
const BRIGHTDESK_RELEASE_TARGETS = Object.freeze([
  Object.freeze({ name: 'Brightdesk-suite', sourceRepository: 'conz20/Brightdesk-suite' }),
  Object.freeze({ name: 'Brightdesk-Pages', sourceRepository: 'conz20/Brightdesk-Pages' }),
  Object.freeze({ name: 'Brightdesk-Sheets', sourceRepository: 'conz20/Brightdesk-Sheets' }),
  Object.freeze({ name: 'Brightdesk-Decks', sourceRepository: 'conz20/Brightdesk-Decks' }),
  Object.freeze({ name: 'Brightdesk-Notes', sourceRepository: 'conz20/Brightdesk-Notes' }),
  Object.freeze({ name: 'Brightdesk-Database', sourceRepository: 'conz20/Brightdesk-Database' }),
  Object.freeze({ name: 'Brightdesk-Forms', sourceRepository: 'conz20/Brightdesk-Forms' }),
  Object.freeze({ name: 'Brightdesk-Lists', sourceRepository: 'conz20/Brightdesk-Lists' }),
  Object.freeze({ name: 'Brightdesk-Planner', sourceRepository: 'conz20/Brightdesk-Planner' }),
  Object.freeze({ name: 'Brightdesk-To-Do', sourceRepository: 'conz20/Brightdesk-To-Do' }),
  Object.freeze({ name: 'Brightdesk-Workspace', sourceRepository: 'conz20/Brightdesk-Workspace' })
]);

const REQUIRED_ARTIFACTS = Object.freeze([
  Object.freeze({ platform: 'windows-x64', format: 'nsis', extension: '.exe' }),
  Object.freeze({ platform: 'macos-universal', format: 'dmg', extension: '.dmg' }),
  Object.freeze({ platform: 'macos-universal', format: 'pkg', extension: '.pkg' }),
  Object.freeze({ platform: 'macos-universal', format: 'zip', extension: '.zip' }),
  Object.freeze({ platform: 'linux-x64', format: 'appimage', extension: '.AppImage' }),
  Object.freeze({ platform: 'linux-x64', format: 'deb', extension: '.deb' })
]);

const PROJECTS = new Map(BRIGHTDESK_RELEASE_TARGETS.map(target => [target.name, target]));
const ARTIFACTS = new Map(REQUIRED_ARTIFACTS.map(item => [item.platform + '/' + item.format, item]));
const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|[0-9A-Za-z-]*[A-Za-z-][0-9A-Za-z-]*)(?:\.(?:0|[1-9]\d*|[0-9A-Za-z-]*[A-Za-z-][0-9A-Za-z-]*))*))?(?:\+([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/;
const STABLE_VERSION = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const SHA1 = /^[a-f0-9]{40}$/i;
const SHA256 = /^[a-f0-9]{64}$/i;
const MINIMUM_OS_VERSION = /^(0|[1-9]\\d*)(?:\\.(0|[1-9]\\d*)){0,3}$/;
const RFC3339 = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

class BrightdeskReleaseManifestError extends Error {
  constructor(message) {
    super(message);
    this.name = 'BrightdeskReleaseManifestError';
    this.code = 'BRIGHTDESK_RELEASE_MANIFEST_INVALID';
  }
}

function invalid(message) {
  throw new BrightdeskReleaseManifestError(message);
}

function plainObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function exactKeys(value, expected, label) {
  if (!plainObject(value)) invalid(label + ' must be a JSON object.');
  const actual = Object.keys(value);
  const unexpected = actual.filter(key => !expected.includes(key));
  const missing = expected.filter(key => !Object.hasOwn(value, key));
  if (unexpected.length || missing.length) {
    invalid(label + ' has missing or unsupported fields.');
  }
}

function isSafeFilename(value, extension) {
  if (typeof value !== 'string'
    || value.length < 1
    || value.length > 180
    || value === '.'
    || value === '..'
    || /[\\/\u0000-\u001f]/.test(value)
    || /[<>:"|?*]/.test(value)
    || /[. ]$/.test(value)
    || !value.toLowerCase().endsWith(extension.toLowerCase())) {
    return false;
  }
  const stem = value.split('.')[0].replace(/[ .]+$/g, '').toUpperCase();
  if (['CON', 'PRN', 'AUX', 'NUL', 'CONIN$', 'CONOUT$', 'CLOCK$'].includes(stem)) return false;
  if (/^(COM|LPT)([1-9]|[¹²³])$/.test(stem)) return false;
  return true;
}

function validateReleaseManifestV1(manifest) {
  exactKeys(manifest, ['schemaVersion', 'releaseVersion', 'createdAt', 'repositories'], 'Manifest');
  if (manifest.schemaVersion !== 1) invalid('Only Brightdesk Release Manifest v1 is supported.');
  if (typeof manifest.releaseVersion !== 'string' || !SEMVER.test(manifest.releaseVersion)) {
    invalid('releaseVersion must be a valid semantic version.');
  }
  if (typeof manifest.createdAt !== 'string' || !RFC3339.test(manifest.createdAt)
    || !Number.isFinite(Date.parse(manifest.createdAt))) {
    invalid('createdAt must be a valid RFC 3339 date-time with a timezone.');
  }
  if (!Array.isArray(manifest.repositories) || manifest.repositories.length !== 11) {
    invalid('The release must contain exactly the Suite and ten approved product repositories.');
  }

  const seenRepositories = new Set();
  const seenFilenames = new Set();
  const minimumOsByPlatform = new Map();
  let artifactCount = 0;
  let productBuildMode = null;
  let suiteBuildCommit = null;

  for (const repository of manifest.repositories) {
    exactKeys(repository, ['name', 'version', 'buildSource', 'artifacts'], 'Repository entry');
    const target = PROJECTS.get(repository.name);
    if (!target || seenRepositories.has(repository.name)) {
      invalid('The manifest contains an unknown or duplicate Brightdesk repository.');
    }
    seenRepositories.add(repository.name);

    if (repository.version !== manifest.releaseVersion) {
      invalid('Every release target must use the manifest releaseVersion.');
    }
    if (typeof repository.version !== 'string' || !SEMVER.test(repository.version)) {
      invalid('A repository contains an invalid semantic version.');
    }

    exactKeys(repository.buildSource, ['repository', 'commit'], 'Build source');
    if (typeof repository.buildSource.repository !== 'string'
      || typeof repository.buildSource.commit !== 'string'
      || !SHA1.test(repository.buildSource.commit)) {
      invalid(repository.name + ' has invalid source provenance.');
    }

    if (repository.name === 'Brightdesk-suite') {
      if (repository.buildSource.repository !== RELEASE_ASSET_REPOSITORY) {
        invalid('The Suite release must be built from the Brightdesk Suite repository.');
      }
      suiteBuildCommit = repository.buildSource.commit.toLowerCase();
    } else {
      const mode = repository.buildSource.repository === RELEASE_ASSET_REPOSITORY
        ? 'embedded-suite'
        : repository.buildSource.repository === target.sourceRepository
          ? 'product-source'
          : null;
      if (!mode || (productBuildMode !== null && productBuildMode !== mode)) {
        invalid('Product build-source repositories must consistently identify either the Suite snapshot or each owning product repository.');
      }
      productBuildMode = mode;
      if (mode === 'embedded-suite'
        && suiteBuildCommit !== null
        && repository.buildSource.commit.toLowerCase() !== suiteBuildCommit) {
        invalid('Embedded product builds must use the exact Suite commit that produced the Suite installer.');
      }
    }

    if (!Array.isArray(repository.artifacts) || repository.artifacts.length !== 6) {
      invalid(repository.name + ' must contain exactly six release artifacts.');
    }

    const seenArtifactTypes = new Set();
    for (const artifact of repository.artifacts) {
      exactKeys(artifact, ['platform', 'format', 'file', 'sizeBytes', 'sha256', 'minimumOsVersion'], 'Artifact entry');
      const key = artifact.platform + '/' + artifact.format;
      const required = ARTIFACTS.get(key);
      if (!required || seenArtifactTypes.has(key)) {
        invalid(repository.name + ' contains an unsupported or duplicate artifact format.');
      }
      seenArtifactTypes.add(key);
      if (!isSafeFilename(artifact.file, required.extension) || seenFilenames.has(artifact.file)) {
        invalid(repository.name + ' contains an unsafe or duplicate artifact filename.');
      }
      if (!Number.isSafeInteger(artifact.sizeBytes) || artifact.sizeBytes <= 0) {
        invalid(repository.name + ' contains an invalid artifact byte size.');
      }
      if (typeof artifact.sha256 !== 'string' || !SHA256.test(artifact.sha256)) {
        invalid(repository.name + ' contains an invalid SHA-256 digest.');
      }
      if (typeof artifact.minimumOsVersion !== 'string'
        || artifact.minimumOsVersion.trim().length === 0
        || artifact.minimumOsVersion.trim().length > 80
        || !MINIMUM_OS_VERSION.test(artifact.minimumOsVersion.trim())) {
        invalid(repository.name + ' contains a missing or invalid minimum operating-system version.');
      }
      const minimumOsVersion = artifact.minimumOsVersion.trim();
      const previousMinimum = minimumOsByPlatform.get(artifact.platform);
      if (previousMinimum && previousMinimum !== minimumOsVersion) {
        invalid('All ' + artifact.platform + ' artifacts must use the same minimum operating-system version.');
      }
      minimumOsByPlatform.set(artifact.platform, minimumOsVersion);
      seenFilenames.add(artifact.file);
      artifactCount += 1;
    }

    if (seenArtifactTypes.size !== REQUIRED_ARTIFACTS.length) {
      invalid(repository.name + ' is missing a required platform artifact.');
    }
  }

  if (seenRepositories.size !== BRIGHTDESK_RELEASE_TARGETS.length || artifactCount !== 66) {
    invalid('The complete release must contain exactly 11 repositories and 66 artifacts.');
  }
  if (productBuildMode === 'embedded-suite') {
    const suiteRecord = manifest.repositories.find(item => item.name === 'Brightdesk-suite');
    const suiteCommit = suiteRecord?.buildSource?.commit?.toLowerCase();
    if (!suiteCommit || manifest.repositories.some(item =>
      item.name !== 'Brightdesk-suite'
        && item.buildSource.commit.toLowerCase() !== suiteCommit
    )) {
      invalid('Every embedded product installer must record the Suite commit that produced it.');
    }
  }

  return { artifactCount, productBuildMode };
}

/**
 * Verify a signed Release Tools v1 manifest. The caller supplies the public-key
 * allow-list from a reviewed, bundled trust file. This module is main-process
 * only and performs no network access, file-system access, or installer actions.
 */
function verifyBrightdeskReleaseManifest({ manifestBytes, signatureBytes, trustedKeys } = {}) {
  const signatureResult = commonLibsVerifier.verifySignedManifest({
    manifestBytes,
    signatureBytes,
    trustedKeys
  });
  const counts = validateReleaseManifestV1(signatureResult.manifest);
  return Object.freeze({
    valid: true,
    keyId: signatureResult.keyId,
    sha256: signatureResult.sha256,
    artifactCount: counts.artifactCount,
    productBuildMode: counts.productBuildMode,
    manifest: signatureResult.manifest
  });
}

function compareStableReleaseVersions(left, right) {
  if (typeof left !== 'string' || typeof right !== 'string'
    || !STABLE_VERSION.test(left) || !STABLE_VERSION.test(right)) return null;
  const a = left.split('.').map(Number);
  const b = right.split('.').map(Number);
  for (let index = 0; index < 3; index += 1) {
    if (a[index] > b[index]) return 1;
    if (a[index] < b[index]) return -1;
  }
  return 0;
}

function createReleaseAssetUrl(version, filename) {
  if (typeof version !== 'string' || !STABLE_VERSION.test(version)
    || typeof filename !== 'string'
    || filename.length === 0
    || filename.length > 180
    || filename === '.'
    || filename === '..'
    || /[\\/\u0000-\u001f]/.test(filename)
    || /[<>:"|?*]/.test(filename)
    || /[. ]$/.test(filename)) {
    throw new TypeError('A valid stable release version and safe artifact filename are required.');
  }
  const extension = filename.slice(filename.lastIndexOf('.'));
  if (!REQUIRED_ARTIFACTS.some(item => item.extension.toLowerCase() === extension.toLowerCase())) {
    throw new TypeError('The release artifact filename has an unsupported extension.');
  }
  return 'https://github.com/' + RELEASE_ASSET_REPOSITORY
    + '/releases/download/v' + version + '/' + encodeURIComponent(filename);
}

module.exports = {
  BRIGHTDESK_RELEASE_TARGETS,
  REQUIRED_ARTIFACTS,
  BrightdeskReleaseManifestError,
  compareStableReleaseVersions,
  createReleaseAssetUrl,
  validateReleaseManifestV1,
  verifyBrightdeskReleaseManifest
};
