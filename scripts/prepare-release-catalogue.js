#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {
  PRODUCT_IDS,
  REQUIRED_ARTIFACTS,
  validateCatalogue
} = require('../src/release-catalogue');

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

const MINIMUM_OS_KEYS = Object.freeze(['windows', 'macos', 'linux']);
const PLATFORM_DIRECTORY_NAMES = Object.freeze({ windows: 'Windows', macos: 'macOS', linux: 'Linux' });
const OFFICIAL_RELEASE_BASE = 'https://github.com/conz20/Brightdesk-suite/releases/download/';

function requireRegularDirectory(directory, label) {
  let info;
  try {
    info = fs.lstatSync(directory);
  } catch {
    throw new Error('The ' + label + ' directory is missing: ' + directory);
  }
  if (!info.isDirectory() || info.isSymbolicLink()) {
    throw new Error('The ' + label + ' path must be a real directory, not a symbolic link.');
  }
  return info;
}

function openRegularFile(filePath, label) {
  let linkInfo;
  try {
    linkInfo = fs.lstatSync(filePath);
  } catch {
    throw new Error('The required ' + label + ' file is missing: ' + filePath);
  }
  if (!linkInfo.isFile() || linkInfo.isSymbolicLink()) {
    throw new Error('The ' + label + ' path must be a regular file, not a symbolic link.');
  }

  const flags = fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0);
  const descriptor = fs.openSync(filePath, flags);
  const fileInfo = fs.fstatSync(descriptor);
  if (
    !fileInfo.isFile()
    || fileInfo.dev !== linkInfo.dev
    || fileInfo.ino !== linkInfo.ino
    || fileInfo.size !== linkInfo.size
  ) {
    fs.closeSync(descriptor);
    throw new Error('The ' + label + ' file changed while it was being inspected.');
  }
  return { descriptor, fileInfo };
}

function sha256File(filePath, label) {
  const opened = openRegularFile(filePath, label);
  const hash = crypto.createHash('sha256');
  const buffer = Buffer.allocUnsafe(1024 * 1024);
  try {
    let bytesRead;
    do {
      bytesRead = fs.readSync(opened.descriptor, buffer, 0, buffer.length, null);
      if (bytesRead > 0) hash.update(buffer.subarray(0, bytesRead));
    } while (bytesRead > 0);
    const finalInfo = fs.fstatSync(opened.descriptor);
    if (finalInfo.size !== opened.fileInfo.size) {
      throw new Error('The ' + label + ' file changed while it was being hashed.');
    }
    return { bytes: finalInfo.size, sha256: hash.digest('hex') };
  } finally {
    fs.closeSync(opened.descriptor);
  }
}

function artifactFileArchitecture(target) {
  if (target.platform !== 'linux') return target.architecture;
  return target.format === 'AppImage' ? 'x86_64' : 'amd64';
}

function expectedArtifactFileName(productId, target, version) {
  const slug = PRODUCT_FILE_SLUGS[productId];
  const linuxLowercase = target.platform === 'linux'
    && !(productId === 'suite' && target.format === 'AppImage');
  const prefix = linuxLowercase ? 'brightdesk-' + slug.toLowerCase() : 'Brightdesk-' + slug;
  return prefix + '-' + version + '-' + artifactFileArchitecture(target) + '.' + target.format;
}

function findArtifactFile(directory, productId, target, version) {
  requireRegularDirectory(directory, productId + ' build output');
  const expected = expectedArtifactFileName(productId, target, version);
  const suffix = ('.' + target.format).toLowerCase();
  const architectureMarker = '-' + artifactFileArchitecture(target) + '.' + target.format;
  const markerIndex = expected.lastIndexOf(architectureMarker);
  if (markerIndex < 0) {
    throw new Error('The expected ' + productId + ' package name does not contain its declared file architecture.');
  }
  const versionPrefix = (expected.slice(0, markerIndex) + '-').toLowerCase();
  const matchingEntries = fs.readdirSync(directory, { withFileTypes: true }).filter(entry => {
    const name = entry.name.toLowerCase();
    return name.startsWith(versionPrefix) && name.endsWith(suffix);
  });

  if (matchingEntries.some(entry => entry.isSymbolicLink())) {
    throw new Error('The ' + productId + ' ' + target.platform + ' ' + target.format + ' package must not be a symbolic link.');
  }
  if (matchingEntries.length === 0) {
    throw new Error('Missing ' + productId + ' ' + target.platform + ' ' + target.format + ' package: expected ' + expected + '.');
  }
  if (matchingEntries.length > 1) {
    throw new Error('Duplicate ' + productId + ' ' + target.platform + ' ' + target.format + ' packages were found.');
  }

  const entry = matchingEntries[0];
  if (entry.name !== expected) {
    throw new Error('The ' + productId + ' ' + target.platform + ' ' + target.format + ' package must be named exactly ' + expected + '; found ' + entry.name + '.');
  }
  if (!entry.isFile() || entry.isSymbolicLink()) {
    throw new Error('The ' + productId + ' ' + target.platform + ' ' + target.format + ' package must be a regular file.');
  }

  return path.join(directory, entry.name);
}

function validateMinimumOsVersions(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Explicit minimum operating-system versions are required for Windows, macOS and Linux.');
  }
  const expectedKeys = [...MINIMUM_OS_KEYS].sort();
  const keys = Object.keys(value).sort();
  if (keys.length !== expectedKeys.length || keys.some((key, index) => key !== expectedKeys[index])) {
    throw new Error('Minimum operating-system versions must specify Windows, macOS and Linux only.');
  }
  for (const key of MINIMUM_OS_KEYS) {
    if (typeof value[key] !== 'string' || value[key].trim().length === 0 || value[key].length > 80) {
      throw new Error('An explicit minimum ' + key + ' operating-system version is required.');
    }
  }
  return Object.freeze({
    windows: value.windows.trim(),
    macos: value.macos.trim(),
    linux: value.linux.trim()
  });
}

function resolvePlatformDirectories(releaseRoot) {
  const present = Object.fromEntries(
    Object.entries(PLATFORM_DIRECTORY_NAMES).map(([platform, folder]) => [
      platform,
      fs.existsSync(path.join(releaseRoot, folder))
    ])
  );
  const presentCount = Object.values(present).filter(Boolean).length;
  if (presentCount > 0 && presentCount !== MINIMUM_OS_KEYS.length) {
    throw new Error('The collected release must contain all three platform output folders: Windows, macOS and Linux.');
  }

  const separated = presentCount === MINIMUM_OS_KEYS.length;
  const directories = Object.fromEntries(
    Object.entries(PLATFORM_DIRECTORY_NAMES).map(([platform, folder]) => [
      platform,
      separated ? path.join(releaseRoot, folder) : releaseRoot
    ])
  );
  for (const [platform, directory] of Object.entries(directories)) {
    requireRegularDirectory(directory, platform + ' platform release output');
  }
  return Object.freeze(directories);
}

function readPackageVersion(rootDir) {
  const packagePath = path.join(rootDir, 'package.json');
  const opened = openRegularFile(packagePath, 'package.json');
  try {
    const contents = fs.readFileSync(opened.descriptor, 'utf8');
    const manifest = JSON.parse(contents);
    if (!manifest || typeof manifest.version !== 'string') {
      throw new Error('The root package.json must declare the release version.');
    }
    return manifest.version;
  } finally {
    fs.closeSync(opened.descriptor);
  }
}

function buildReleaseCataloguePayload({
  rootDir = path.resolve(__dirname, '..'),
  sourceCommit = process.env.GITHUB_SHA || process.env.BRIGHTDESK_SOURCE_COMMIT,
  generatedAt = new Date().toISOString(),
  minimumOsVersions
} = {}) {
  const root = path.resolve(rootDir);
  const version = readPackageVersion(root);
  if (typeof sourceCommit !== 'string' || !/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(sourceCommit)) {
    throw new Error('A full source revision SHA from the exact release build is required.');
  }
  const osVersions = validateMinimumOsVersions(minimumOsVersions);

  const lockPath = path.join(root, 'package-lock.json');
  const lockDigest = sha256File(lockPath, 'package-lock.json').sha256;
  const releaseRoot = path.join(root, 'release');
  requireRegularDirectory(releaseRoot, 'release output');
  const platformDirectories = resolvePlatformDirectories(releaseRoot);

  const releases = PRODUCT_IDS.map(productId => {
    const artifacts = REQUIRED_ARTIFACTS.map(target => {
      const platformRoot = platformDirectories[target.platform];
      const directory = productId === 'suite'
        ? platformRoot
        : path.join(platformRoot, 'apps', productId);
      const filePath = findArtifactFile(directory, productId, target, version);
      const file = sha256File(filePath, productId + ' ' + target.platform + ' ' + target.format + ' installer');
      const fileName = path.basename(filePath);
      return {
        platform: target.platform,
        architecture: target.architecture,
        format: target.format,
        fileName,
        downloadUrl: OFFICIAL_RELEASE_BASE + 'v' + version + '/' + encodeURIComponent(fileName),
        bytes: file.bytes,
        sha256: file.sha256,
        minimumOsVersion: osVersions[target.platform]
      };
    });

    return {
      productId,
      version,
      sourceCommit,
      dependencyLockSha256: lockDigest,
      artifacts
    };
  });

  const payload = {
    schemaVersion: 1,
    generatedAt,
    channel: 'stable',
    releases
  };
  validateCatalogue(payload);
  return payload;
}

function writeUnsignedCataloguePayload(payload, {
  rootDir = path.resolve(__dirname, '..'),
  outputPath = path.join(rootDir, 'release', 'brightdesk-release-catalogue.payload.json')
} = {}) {
  validateCatalogue(payload);
  const destination = path.resolve(outputPath);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  const temporary = destination + '.' + process.pid + '.' + crypto.randomBytes(6).toString('hex') + '.tmp';
  const data = JSON.stringify(payload, null, 2) + '\n';

  try {
    fs.writeFileSync(temporary, data, { flag: 'wx', mode: 0o600 });
    fs.renameSync(temporary, destination);
  } catch (error) {
    try {
      fs.unlinkSync(temporary);
    } catch {}
    throw error;
  }

  return destination;
}

if (require.main === module) {
  try {
    const rootDir = path.resolve(__dirname, '..');
    const payload = buildReleaseCataloguePayload({
      rootDir,
      sourceCommit: process.env.GITHUB_SHA || process.env.BRIGHTDESK_SOURCE_COMMIT,
      minimumOsVersions: {
        windows: process.env.BRIGHTDESK_MINIMUM_WINDOWS_VERSION,
        macos: process.env.BRIGHTDESK_MINIMUM_MACOS_VERSION,
        linux: process.env.BRIGHTDESK_MINIMUM_LINUX_VERSION
      }
    });
    const requestedOutputPath = process.env.BRIGHTDESK_CATALOGUE_OUTPUT;
    const outputOptions = requestedOutputPath ? { rootDir, outputPath: requestedOutputPath } : { rootDir };
    const outputPath = writeUnsignedCataloguePayload(payload, outputOptions);
    console.log('Prepared an unsigned release catalogue: ' + outputPath);
    console.log('Verified ' + payload.releases.length + ' release targets and ' + (payload.releases.length * REQUIRED_ARTIFACTS.length) + ' installer packages.');
    console.log('The payload is not signed or published. Do not use it for customer updates until the approved production signing and release gates are complete.');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = {
  PRODUCT_FILE_SLUGS,
  expectedArtifactFileName,
  buildReleaseCataloguePayload,
  writeUnsignedCataloguePayload
};
