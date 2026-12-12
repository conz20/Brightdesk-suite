'use strict';

const fs = require('node:fs/promises');
const fsConstants = require('node:fs').constants;
const path = require('node:path');

const SOURCE_REPOSITORY = 'conz20/Brightdesk-suite';
const STAGING_DIRECTORY_NAME = '.brightdesk-manifest-work';
const RELEASE_TARGETS = Object.freeze([
  Object.freeze({ name: 'Brightdesk-suite', id: null, slug: 'Office-Suite' }),
  Object.freeze({ name: 'Brightdesk-Pages', id: 'pages', slug: 'Pages' }),
  Object.freeze({ name: 'Brightdesk-Sheets', id: 'sheets', slug: 'Sheets' }),
  Object.freeze({ name: 'Brightdesk-Decks', id: 'slides', slug: 'Decks' }),
  Object.freeze({ name: 'Brightdesk-Notes', id: 'notes', slug: 'Notes' }),
  Object.freeze({ name: 'Brightdesk-Database', id: 'database', slug: 'Database' }),
  Object.freeze({ name: 'Brightdesk-Forms', id: 'forms', slug: 'Forms' }),
  Object.freeze({ name: 'Brightdesk-Lists', id: 'lists', slug: 'Lists' }),
  Object.freeze({ name: 'Brightdesk-Planner', id: 'planner', slug: 'Planner' }),
  Object.freeze({ name: 'Brightdesk-To-Do', id: 'todo', slug: 'To-Do' }),
  Object.freeze({ name: 'Brightdesk-Workspace', id: 'loop', slug: 'Workspace' })
]);
const RELEASE_ARTIFACTS = Object.freeze([
  Object.freeze({ platform: 'windows-x64', format: 'nsis', directory: 'Windows', extension: '.exe' }),
  Object.freeze({ platform: 'macos-universal', format: 'dmg', directory: 'macOS', extension: '.dmg' }),
  Object.freeze({ platform: 'macos-universal', format: 'pkg', directory: 'macOS', extension: '.pkg' }),
  Object.freeze({ platform: 'macos-universal', format: 'zip', directory: 'macOS', extension: '.zip' }),
  Object.freeze({ platform: 'linux-x64', format: 'appimage', directory: 'Linux', extension: '.AppImage' }),
  Object.freeze({ platform: 'linux-x64', format: 'deb', directory: 'Linux', extension: '.deb' })
]);
const RELEASE_VERSION = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const COMMIT_SHA = /^[a-f0-9]{40}$/i;
const RESERVED_WINDOWS_STEM = /^(CON|PRN|AUX|NUL|CONIN\$|CONOUT\$|CLOCK\$|COM([1-9]|[¹²³])|LPT([1-9]|[¹²³]))$/i;

function assertSafeFilename(filename) {
  if (typeof filename !== 'string'
    || filename.length === 0
    || filename === '.'
    || filename === '..'
    || path.basename(filename) !== filename
    || filename.includes('/')
    || filename.includes('\\')
    || [...filename].some(character => character.charCodeAt(0) < 32)
    || /[<>:"|?*]/.test(filename)
    || /[. ]$/.test(filename)
    || RESERVED_WINDOWS_STEM.test(filename.split('.')[0])) {
    throw new Error('Unsafe installer filename encountered in the collected release bundle.');
  }
}

function validateMinimumOsVersion(value, platformLabel) {
  if (typeof value !== 'string'
    || value.trim().length === 0
    || value.trim().length > 80
    || !/^(0|[1-9]\\d*)(?:\\.(0|[1-9]\\d*)){0,3}$/.test(value.trim())) {
    throw new TypeError('An explicit numeric minimum ' + platformLabel + ' version is required.');
  }
  return value.trim();
}

function suitePrefix(artifact, version) {
  if (artifact.platform === 'linux-x64' && artifact.format === 'deb') {
    return 'brightdesk-office-suite-' + version + '-';
  }
  return 'Brightdesk-Office-Suite-' + version + '-';
}

function productPrefix(target, artifact, version) {
  if (artifact.platform === 'linux-x64') {
    return 'brightdesk-' + target.slug.toLowerCase() + '-' + version + '-';
  }
  return 'Brightdesk-' + target.slug + '-' + version + '-';
}

async function assertRegularDirectory(directory, label) {
  let metadata;
  try {
    metadata = await fs.lstat(directory);
  } catch (error) {
    if (error.code === 'ENOENT') throw new Error(label + ' is missing from the collected release bundle.');
    throw error;
  }
  if (metadata.isSymbolicLink() || !metadata.isDirectory()) {
    throw new Error(label + ' must be a real directory, not a symbolic link or special entry.');
  }
}

async function collectRegularFiles(directory, { recursive }) {
  await assertRegularDirectory(directory, 'Installer source directory');
  const result = [];
  const entries = await fs.readdir(directory, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isSymbolicLink()) {
      throw new Error('A symbolic link was found in the collected installer source tree: ' + entry.name);
    }
    if (entry.isDirectory()) {
      if (recursive) {
        result.push(...await collectRegularFiles(fullPath, { recursive: true }));
      }
      continue;
    }
    if (!entry.isFile()) {
      throw new Error('A non-regular entry was found in the collected installer source tree: ' + entry.name);
    }
    result.push(fullPath);
  }
  return result;
}

async function findInstallerFile(directory, prefix, extension, { recursive }) {
  const files = await collectRegularFiles(directory, { recursive });
  const prefixLower = prefix.toLowerCase();
  const extensionLower = extension.toLowerCase();
  const matches = files.filter(file => {
    const filename = path.basename(file);
    return filename.toLowerCase().startsWith(prefixLower)
      && filename.toLowerCase().endsWith(extensionLower);
  });

  if (matches.length !== 1) {
    throw new Error(
      'Expected exactly one matching installer for ' + prefix + '*' + extension
      + ' in ' + directory + '; found ' + matches.length + '.'
    );
  }

  const sourcePath = matches[0];
  const filename = path.basename(sourcePath);
  assertSafeFilename(filename);
  if (!filename.startsWith(prefix) || !filename.endsWith(extension)) {
    throw new Error('Installer filename does not use the canonical Brightdesk case and extension: ' + filename);
  }

  const metadata = await fs.lstat(sourcePath);
  if (metadata.isSymbolicLink() || !metadata.isFile() || metadata.size <= 0) {
    throw new Error('Installer must be a non-empty regular file: ' + filename);
  }
  return { sourcePath, filename, size: metadata.size };
}

async function prepareSignedReleaseInputs({
  releaseRoot,
  version,
  commit,
  minimumOsVersions,
  createdAt = new Date().toISOString()
} = {}) {
  if (typeof releaseRoot !== 'string' || !path.isAbsolute(releaseRoot)) {
    throw new TypeError('An absolute collected release directory is required.');
  }
  if (typeof version !== 'string' || !RELEASE_VERSION.test(version)) {
    throw new TypeError('The collected Brightdesk release must use a stable semantic version.');
  }
  if (typeof commit !== 'string' || !COMMIT_SHA.test(commit)) {
    throw new TypeError('The exact 40-character Suite source commit is required for release provenance.');
  }
  if (!minimumOsVersions || typeof minimumOsVersions !== 'object' || Array.isArray(minimumOsVersions)
    || Object.keys(minimumOsVersions).sort().join(',') !== 'linux,macos,windows') {
    throw new TypeError('Explicit minimum Windows, macOS and Linux versions are required.');
  }
  const minimumOsByPlatform = Object.freeze({
    'windows-x64': validateMinimumOsVersion(minimumOsVersions.windows, 'Windows'),
    'macos-universal': validateMinimumOsVersion(minimumOsVersions.macos, 'macOS'),
    'linux-x64': validateMinimumOsVersion(minimumOsVersions.linux, 'Linux kernel')
  });
  if (typeof createdAt !== 'string'
    || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(createdAt)
    || !Number.isFinite(Date.parse(createdAt))) {
    throw new TypeError('A valid RFC 3339 release creation time with an explicit timezone is required.');
  }

  const root = path.resolve(releaseRoot);
  await assertRegularDirectory(root, 'Collected release root');

  const workDirectory = path.join(root, STAGING_DIRECTORY_NAME);
  const artifactsDirectory = path.join(workDirectory, 'artifacts');
  const inputPath = path.join(workDirectory, 'manifest-input.json');
  await fs.mkdir(workDirectory, { recursive: false, mode: 0o700 });
  await fs.mkdir(artifactsDirectory, { recursive: false, mode: 0o700 });

  const repositories = [];
  const stagedNames = new Set();

  try {
    for (const target of RELEASE_TARGETS) {
      const artifacts = [];
      for (const artifact of RELEASE_ARTIFACTS) {
        const platformDirectory = path.join(root, artifact.directory);
        const sourceDirectory = target.id === null
          ? platformDirectory
          : path.join(platformDirectory, 'apps', target.id);
        const prefix = target.id === null
          ? suitePrefix(artifact, version)
          : productPrefix(target, artifact, version);
        const selected = await findInstallerFile(sourceDirectory, prefix, artifact.extension, {
          recursive: target.id !== null
        });

        if (stagedNames.has(selected.filename)) {
          throw new Error('Two Brightdesk targets produced the same installer filename: ' + selected.filename);
        }
        stagedNames.add(selected.filename);

        const destination = path.join(artifactsDirectory, selected.filename);
        await fs.copyFile(selected.sourcePath, destination, fsConstants.COPYFILE_EXCL);
        const stagedMetadata = await fs.lstat(destination);
        if (stagedMetadata.isSymbolicLink() || !stagedMetadata.isFile()
          || stagedMetadata.size !== selected.size || stagedMetadata.size <= 0) {
          throw new Error('The staged installer does not match its collected source file: ' + selected.filename);
        }

        artifacts.push({
          platform: artifact.platform,
          format: artifact.format,
          file: selected.filename,
          minimumOsVersion: minimumOsByPlatform[artifact.platform]
        });
      }
      repositories.push({
        name: target.name,
        version,
        buildSource: {
          repository: SOURCE_REPOSITORY,
          commit: commit.toLowerCase()
        },
        artifacts
      });
    }

    if (repositories.length !== 11 || stagedNames.size !== 66) {
      throw new Error('The release staging step did not produce exactly 11 targets and 66 unique installers.');
    }

    const input = {
      schemaVersion: 1,
      releaseVersion: version,
      createdAt,
      repositories
    };
    await fs.writeFile(inputPath, JSON.stringify(input, null, 2) + '\n', {
      flag: 'wx',
      mode: 0o600
    });

    const stagedFiles = await fs.readdir(artifactsDirectory);
    if (stagedFiles.length !== 66 || stagedFiles.some(name => !stagedNames.has(name))) {
      throw new Error('The flat release staging directory does not contain exactly the 66 declared installer files.');
    }

    return Object.freeze({
      inputPath,
      artifactsDirectory,
      workDirectory,
      repositoryCount: repositories.length,
      artifactCount: stagedNames.size
    });
  } catch (error) {
    // Preserve the failed work directory for the job log's diagnostics; the job fails and is not uploaded.
    throw error;
  }
}

if (require.main === module) {
  const [releaseRootArgument, versionArgument, commitArgument, ...extra] = process.argv.slice(2);
  if (!releaseRootArgument || !versionArgument || !commitArgument || extra.length) {
    process.stderr.write(
      'Usage: node scripts/prepare-signed-release.js <release-root> <stable-version> <exact-suite-commit>\n'
    );
    process.exitCode = 2;
  } else {
    prepareSignedReleaseInputs({
      releaseRoot: path.resolve(releaseRootArgument),
      version: versionArgument,
      commit: commitArgument,
      minimumOsVersions: {
        windows: process.env.BRIGHTDESK_MINIMUM_WINDOWS_VERSION,
        macos: process.env.BRIGHTDESK_MINIMUM_MACOS_VERSION,
        linux: process.env.BRIGHTDESK_MINIMUM_LINUX_VERSION
      }
    }).then(result => {
      process.stdout.write(
        'Prepared ' + result.repositoryCount + ' Brightdesk release records and '
        + result.artifactCount + ' real installer files for Release Tools v1.\n'
      );
    }).catch(error => {
      process.stderr.write('Brightdesk release staging failed: ' + (error.message || 'unknown error') + '\n');
      process.exitCode = 1;
    });
  }
}

module.exports = {
  RELEASE_TARGETS,
  RELEASE_ARTIFACTS,
  SOURCE_REPOSITORY,
  prepareSignedReleaseInputs
};
