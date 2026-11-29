'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { validateCompleteBrightdeskReleaseManifest, PRODUCT_REPOSITORIES, RELEASE_ASSET_REPOSITORY } = require('../src/product-release-manifest');

const EXPECTED_PRODUCT_IDS = Object.freeze([...Object.keys(PRODUCT_REPOSITORIES), 'suite']);
const EXPECTED_PLATFORMS = Object.freeze(['win', 'mac', 'linux']);
const SUPPORTED_PACKAGE_EXTENSIONS = new Set(['.exe', '.dmg', '.pkg', '.zip', '.appimage', '.deb', '.msi', '.rpm']);
const FORMATS_BY_PLATFORM = Object.freeze({
  win: Object.freeze([
    { extension: '.exe', manifestPlatform: 'windows', architecture: 'x64', format: 'nsis-exe' }
  ]),
  mac: Object.freeze([
    { extension: '.dmg', manifestPlatform: 'macos', architecture: 'universal', format: 'dmg' },
    { extension: '.pkg', manifestPlatform: 'macos', architecture: 'universal', format: 'pkg' },
    { extension: '.zip', manifestPlatform: 'macos', architecture: 'universal', format: 'zip' }
  ]),
  linux: Object.freeze([
    { extension: '.appimage', manifestPlatform: 'linux', architecture: 'x64', format: 'AppImage' },
    { extension: '.deb', manifestPlatform: 'linux', architecture: 'x64', format: 'deb' }
  ])
});
const SEMVER_PATTERN = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

function fail(message) {
  throw new TypeError('Invalid Brightdesk release artifacts: ' + message);
}

function validateBuildMatrix({ builds, version, runId, owner }) {
  if (!Array.isArray(builds) || builds.length !== 33) {
    fail('the build matrix must contain exactly 33 unique build entries.');
  }
  if (typeof version !== 'string' || !SEMVER_PATTERN.test(version)) {
    fail('the Suite release version must be stable semantic versioning.');
  }
  if (!/^[1-9]\d*$/.test(String(runId || ''))) {
    fail('a valid Brightdesk Suite workflow run ID is required.');
  }
  if (owner !== 'conz20') {
    fail('the release must be coordinated by the approved Brightdesk Suite repository owner.');
  }

  const expectedKeys = new Set();
  for (const productId of EXPECTED_PRODUCT_IDS) {
    for (const platform of EXPECTED_PLATFORMS) {
      expectedKeys.add(productId + ':' + platform);
    }
  }

  const seenKeys = new Set();
  const seenArtifacts = new Set();
  const sourceCommits = new Map();

  for (const build of builds) {
    if (!build || !EXPECTED_PRODUCT_IDS.includes(build.productId) || !EXPECTED_PLATFORMS.includes(build.platform)) {
      fail('the build matrix contains an unsupported product or platform.');
    }
    const key = build.productId + ':' + build.platform;
    if (seenKeys.has(key)) fail('the build matrix must contain exactly 33 unique build entries.');
    seenKeys.add(key);

    const expectedRepository = build.productId === 'suite'
      ? RELEASE_ASSET_REPOSITORY
      : PRODUCT_REPOSITORIES[build.productId];
    if (build.sourceRepository !== expectedRepository) {
      fail(build.productId + ' does not use its approved source repository.');
    }
    if (build.version !== version) {
      fail(build.productId + ' build version must match the Suite release version.');
    }
    const expectedRunner = build.platform === 'win'
      ? 'windows-latest'
      : build.platform === 'mac'
        ? 'macos-latest'
        : 'ubuntu-latest';
    if (build.runner !== expectedRunner) {
      fail(build.productId + ' ' + build.platform + ' must use GitHub-hosted runner ' + expectedRunner + '.');
    }
    if (typeof build.sourceCommit !== 'string' || !/^[a-f0-9]{40}$/i.test(build.sourceCommit)) {
      fail(build.productId + ' build must identify its exact source commit.');
    }
    const previousCommit = sourceCommits.get(build.sourceRepository);
    if (previousCommit && previousCommit !== build.sourceCommit.toLowerCase()) {
      fail(build.productId + ' platform builds must use the same source commit.');
    }
    sourceCommits.set(build.sourceRepository, build.sourceCommit.toLowerCase());

    const expectedArtifactName = 'Brightdesk-' + build.productId + '-' + build.platform;
    if (build.artifactName !== expectedArtifactName || seenArtifacts.has(build.artifactName)) {
      fail('the build matrix contains an invalid or duplicate artifact name.');
    }
    seenArtifacts.add(build.artifactName);
  }

  if (seenKeys.size !== expectedKeys.size || [...expectedKeys].some(key => !seenKeys.has(key))) {
    fail('the build matrix must include all eleven projects on all three platforms.');
  }
}

function listFilesRecursively(directory) {
  if (!fs.existsSync(directory) || !fs.statSync(directory).isDirectory()) {
    fail('a required platform build artifact is missing: ' + path.basename(directory) + '.');
  }
  const files = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    const stats = fs.lstatSync(fullPath);
    if (stats.isSymbolicLink()) fail('symbolic links are not allowed inside installer artifacts.');
    if (entry.isDirectory()) {
      files.push(...listFilesRecursively(fullPath));
    } else if (entry.isFile()) {
      files.push(fullPath);
    } else {
      fail('an unsupported filesystem entry was found in a build artifact.');
    }
  }
  return files;
}

async function sha256File(filePath) {
  const hash = crypto.createHash('sha256');
  for await (const chunk of fs.createReadStream(filePath)) hash.update(chunk);
  return hash.digest('hex');
}

async function createReleaseManifest({ artifactRoot, outputDirectory, builds, version, runId, owner }) {
  validateBuildMatrix({ builds, version, runId, owner });

  if (typeof artifactRoot !== 'string' || !fs.existsSync(artifactRoot) || !fs.statSync(artifactRoot).isDirectory()) {
    fail('the downloaded build-artifact directory is missing.');
  }
  if (typeof outputDirectory !== 'string' || outputDirectory.trim() === '') {
    fail('a release output directory is required.');
  }
  fs.mkdirSync(outputDirectory, { recursive: true });
  if (fs.readdirSync(outputDirectory).length !== 0) {
    fail('the release output directory must be empty to prevent stale files from being published.');
  }

  const packageRecords = [];
  const seenNames = new Set();
  const workflowRunUrl = 'https://github.com/' + RELEASE_ASSET_REPOSITORY + '/actions/runs/' + runId;

  for (const build of builds) {
    const artifactDirectory = path.join(artifactRoot, build.artifactName);
    const actualPaths = listFilesRecursively(artifactDirectory);
    const foundPackages = actualPaths.filter(filePath =>
      SUPPORTED_PACKAGE_EXTENSIONS.has(path.extname(filePath).toLowerCase())
    );
    const expectedFormats = FORMATS_BY_PLATFORM[build.platform];
    const actualExtensions = foundPackages.map(filePath => path.extname(filePath).toLowerCase());

    if (foundPackages.length !== expectedFormats.length
      || expectedFormats.some(format => actualExtensions.filter(ext => ext === format.extension).length !== 1)
      || actualExtensions.some(ext => !expectedFormats.some(format => format.extension === ext))) {
      fail(build.productId + ' ' + build.platform + ' must contain exactly the expected installer formats.');
    }

    for (const expected of expectedFormats) {
      const sourceFile = foundPackages.find(filePath => path.extname(filePath).toLowerCase() === expected.extension);
      const fileName = path.basename(sourceFile);
      if (seenNames.has(fileName)) fail('installer filenames must be unique across all 66 packages.');
      seenNames.add(fileName);

      const stats = fs.statSync(sourceFile);
      if (!stats.isFile() || stats.size <= 0) fail(build.productId + ' contains an empty or invalid installer file.');

      const destinationFile = path.join(outputDirectory, fileName);
      if (fs.existsSync(destinationFile)) fail('an installer filename would overwrite another release asset.');
      const digest = await sha256File(sourceFile);
      fs.copyFileSync(sourceFile, destinationFile);

      packageRecords.push({
        productId: build.productId,
        sourceRepository: build.sourceRepository,
        version,
        platform: expected.manifestPlatform,
        architecture: expected.architecture,
        format: expected.format,
        fileName,
        downloadUrl: 'https://github.com/' + RELEASE_ASSET_REPOSITORY + '/releases/download/v'
          + version + '/' + encodeURIComponent(fileName),
        sizeBytes: stats.size,
        sha256: digest,
        sourceCommit: build.sourceCommit.toLowerCase(),
        buildWorkflowRunUrl: workflowRunUrl
      });
    }
  }

  packageRecords.sort((left, right) =>
    left.productId.localeCompare(right.productId)
    || left.platform.localeCompare(right.platform)
    || left.format.localeCompare(right.format)
  );

  const manifest = validateCompleteBrightdeskReleaseManifest({
    schemaVersion: 1,
    packages: packageRecords
  });
  const manifestPath = path.join(outputDirectory, 'brightdesk-release-manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', { flag: 'wx' });

  const checksumLines = [];
  for (const item of [...manifest.packages].sort((left, right) => left.fileName.localeCompare(right.fileName))) {
    checksumLines.push(item.sha256 + '  ' + item.fileName);
  }
  const checksumPath = path.join(outputDirectory, 'SHA256SUMS.txt');
  fs.writeFileSync(checksumPath, checksumLines.join('\n') + '\n', { flag: 'wx' });

  return {
    version,
    productCount: EXPECTED_PRODUCT_IDS.length,
    packageCount: manifest.packages.length,
    manifestPath,
    checksumPath
  };
}

async function main() {
  const artifactRoot = process.argv[2];
  const outputDirectory = process.argv[3];
  const builds = JSON.parse(process.env.BRIGHTDESK_BUILDS_JSON || 'null');
  const result = await createReleaseManifest({
    artifactRoot,
    outputDirectory,
    builds,
    version: process.env.BRIGHTDESK_VERSION,
    runId: process.env.GITHUB_RUN_ID,
    owner: process.env.GITHUB_REPOSITORY_OWNER
  });

  const summary = [
    '## Brightdesk release package collection',
    '',
    '- Release version: ' + result.version,
    '- Projects verified: ' + result.productCount,
    '- Installer packages verified: ' + result.packageCount + ' of 66',
    '- Sidecar files: manifest and SHA-256 checksum list',
    '- Every package has a non-zero size, SHA-256 digest and exact source commit.',
    '- The Suite workflow run is recorded as build evidence.'
  ].join('\n') + '\n';
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
  process.stdout.write('Verified all 66 installer packages for Brightdesk ' + result.version + '.\n');
}

if (require.main === module) {
  main().catch(error => {
    const message = error instanceof Error ? error.message : 'Unknown release-artifact collection error.';
    process.stderr.write('::error title=Brightdesk release artifact collection failed::' + message + '\n');
    process.exitCode = 1;
  });
}

module.exports = {
  EXPECTED_PRODUCT_IDS,
  EXPECTED_PLATFORMS,
  FORMATS_BY_PLATFORM,
  validateBuildMatrix,
  listFilesRecursively,
  sha256File,
  createReleaseManifest
};
