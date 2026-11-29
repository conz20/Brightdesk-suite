'use strict';

const { PRODUCT_REPOSITORIES } = require('../product-release-manifest');

const VERSION_PATTERN = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const NODE_VERSION_PATTERN = /^24\.\d+\.\d+$/;
const TOOLCHAIN_VERSION_PATTERN = /^\d+\.\d+\.\d+$/;
const PLATFORMS = Object.freeze(['win', 'mac', 'linux']);

function fail(message) {
  throw new TypeError('Invalid Brightdesk release build source: ' + message);
}

function scriptUsesNativeBuild(scripts, scriptName, seen = new Set()) {
  if (!scripts || typeof scripts !== 'object' || typeof scriptName !== 'string') return false;
  if (seen.has(scriptName)) return false;
  const source = scripts[scriptName];
  if (typeof source !== 'string') return false;
  if (/\bnative:build\b/.test(source)) return true;

  seen.add(scriptName);
  const nestedScripts = [...source.matchAll(/\bnpm\s+run\s+([A-Za-z0-9:_-]+)/g)]
    .map(match => match[1]);
  return nestedScripts.some(name => scriptUsesNativeBuild(scripts, name, seen));
}

function validateSource({ owner, productId, sourceRepository, sourceCommit, defaultBranch, packageJson, rustVersion, expectedVersion }) {
  if (typeof productId !== 'string' || !Object.hasOwn(PRODUCT_REPOSITORIES, productId)) {
    fail('an unsupported customer product ID was supplied.');
  }
  if (sourceRepository !== PRODUCT_REPOSITORIES[productId]) {
    fail(productId + ' must use its approved source repository.');
  }
  if (typeof sourceCommit !== 'string' || !/^[a-f0-9]{40}$/i.test(sourceCommit)) {
    fail(productId + ' must be pinned to an exact 40-character source commit.');
  }
  if (typeof defaultBranch !== 'string' || !/^[A-Za-z0-9._/-]{1,200}$/.test(defaultBranch)) {
    fail(productId + ' has an invalid default branch name.');
  }
  if (!packageJson || typeof packageJson !== 'object' || Array.isArray(packageJson)) {
    fail(productId + ' has no valid package.json manifest.');
  }
  if (packageJson.version !== expectedVersion) {
    fail(productId + ' version must match Suite version ' + expectedVersion + '.');
  }
  const nodeVersion = packageJson.engines?.node;
  if (typeof nodeVersion !== 'string' || !NODE_VERSION_PATTERN.test(nodeVersion)) {
    fail(productId + ' must declare an exact Node.js 24 patch version.');
  }

  const scripts = packageJson.scripts || {};
  for (const name of ['check:node', 'lock:verify', 'verify:licenses', 'test', 'release:preflight']) {
    if (typeof scripts[name] !== 'string' || scripts[name].trim() === '') {
      fail(productId + ' is missing required release validation script ' + name + '.');
    }
  }

  const hasNativeEngine = typeof scripts['native:build'] === 'string' && scripts['native:build'].trim() !== '';
  if (hasNativeEngine && (typeof rustVersion !== 'string' || !TOOLCHAIN_VERSION_PATTERN.test(rustVersion))) {
    fail(productId + ' requires an exact pinned rust-toolchain.toml channel.');
  }

  return {
    productId,
    sourceRepository,
    repositoryName: sourceRepository.split('/')[1],
    sourceCommit: sourceCommit.toLowerCase(),
    defaultBranch,
    version: packageJson.version,
    nodeVersion,
    rustVersion: hasNativeEngine ? rustVersion : null,
    hasNativeEngine,
    requiresRustForBuild: hasNativeEngine
  };
}

function selectProductScripts(project, packageJson, platform) {
  const scripts = packageJson.scripts || {};
  const productBuild = 'dist:product:' + platform;
  const productVerify = 'verify:product:' + platform;
  const desktopBuild = 'dist:desktop:' + platform;
  const desktopVerify = 'verify:desktop:' + platform;

  if (typeof scripts[productBuild] === 'string' && typeof scripts[productVerify] === 'string') {
    return { buildScript: productBuild, verifyScript: productVerify };
  }
  if (typeof scripts[desktopBuild] === 'string' && typeof scripts[desktopVerify] === 'string') {
    return { buildScript: desktopBuild, verifyScript: desktopVerify };
  }
  fail(project.productId + ' is missing the paired installer build and verification scripts for ' + platform + '.');
}

function createReleaseBuildMatrices({
  owner,
  suiteCommit,
  suitePackageJson,
  suiteRustVersion,
  productSources
}) {
  if (typeof owner !== 'string' || !/^[A-Za-z0-9-]+$/.test(owner)) {
    fail('a valid GitHub owner is required.');
  }
  if (typeof suiteCommit !== 'string' || !/^[a-f0-9]{40}$/i.test(suiteCommit)) {
    fail('Suite must be pinned to its exact workflow commit.');
  }
  if (!suitePackageJson || typeof suitePackageJson !== 'object' || Array.isArray(suitePackageJson)) {
    fail('Suite package.json is unavailable.');
  }
  const version = suitePackageJson.version;
  if (typeof version !== 'string' || !VERSION_PATTERN.test(version)) {
    fail('Suite must declare a stable semantic release version.');
  }
  if (!Array.isArray(productSources)) {
    fail('all ten approved product repositories must be supplied.');
  }

  const expectedRepositories = Object.entries(PRODUCT_REPOSITORIES);
  const expectedIds = new Set(expectedRepositories.map(([id]) => id));
  const actualIds = new Set();
  for (const source of productSources) {
    if (!source || !expectedIds.has(source.productId)) {
      fail('all ten approved product repositories must be supplied and no others.');
    }
    if (actualIds.has(source.productId)) {
      fail('duplicate product repository ' + source.productId + '.');
    }
    actualIds.add(source.productId);
  }
  if (actualIds.size !== expectedIds.size) {
    fail('all ten approved product repositories must be supplied.');
  }

  const suiteScripts = suitePackageJson.scripts || {};
  const suiteProject = {
    productId: 'suite',
    sourceRepository: owner + '/Brightdesk-suite',
    repositoryName: 'Brightdesk-suite',
    sourceCommit: suiteCommit.toLowerCase(),
    defaultBranch: 'workflow-ref',
    version,
    nodeVersion: suitePackageJson.engines?.node,
    rustVersion: suiteRustVersion || null,
    hasNativeEngine: typeof suiteScripts['native:build'] === 'string' && suiteScripts['native:build'].trim() !== '',
    requiresRustForBuild: false
  };
  if (typeof suiteProject.nodeVersion !== 'string' || !NODE_VERSION_PATTERN.test(suiteProject.nodeVersion)) {
    fail('Suite must declare an exact Node.js 24 patch version.');
  }
  for (const name of ['check:node', 'lock:verify', 'verify:licenses', 'test', 'release:preflight']) {
    if (typeof suiteScripts[name] !== 'string' || suiteScripts[name].trim() === '') {
      fail('Suite is missing required release validation script ' + name + '.');
    }
  }
  if (suiteProject.hasNativeEngine) {
    if (typeof suiteRustVersion !== 'string' || !TOOLCHAIN_VERSION_PATTERN.test(suiteRustVersion)) {
      fail('Suite requires an exact pinned rust-toolchain.toml channel.');
    }
    suiteProject.requiresRustForBuild = scriptUsesNativeBuild(suiteScripts, 'dist:win')
      || scriptUsesNativeBuild(suiteScripts, 'dist:mac')
      || scriptUsesNativeBuild(suiteScripts, 'dist:linux');
  }

  const orderedSources = expectedRepositories.map(([productId]) =>
    productSources.find(source => source.productId === productId)
  );
  const projects = [
    ...orderedSources.map(source => validateSource({
      owner,
      ...source,
      expectedVersion: version
    })),
    suiteProject
  ];

  const builds = [];
  for (const project of projects) {
    const packageJson = project.productId === 'suite'
      ? suitePackageJson
      : orderedSources.find(source => source.productId === project.productId).packageJson;
    for (const platform of PLATFORMS) {
      let buildScript;
      let verifyScript;
      if (project.productId === 'suite') {
        buildScript = 'dist:' + platform;
        verifyScript = 'release:verify:' + platform;
        if (typeof packageJson.scripts?.[buildScript] !== 'string'
          || typeof packageJson.scripts?.[verifyScript] !== 'string') {
          fail('Suite is missing installer build and verification scripts for ' + platform + '.');
        }
      } else {
        ({ buildScript, verifyScript } = selectProductScripts(project, packageJson, platform));
      }

      const buildRequiresNative = project.hasNativeEngine
        && scriptUsesNativeBuild(packageJson.scripts, buildScript);
      builds.push({
        ...project,
        platform,
        buildScript,
        verifyScript,
        artifactName: 'Brightdesk-' + project.productId + '-' + platform,
        runner: platform === 'win' ? 'windows-latest' : platform === 'mac' ? 'macos-latest' : 'ubuntu-latest',
        runNativeBuildSeparately: project.hasNativeEngine && !buildRequiresNative
      });
    }
  }

  return {
    version,
    projects: projects.map(project => ({ ...project })),
    builds
  };
}

module.exports = {
  PLATFORMS,
  NODE_VERSION_PATTERN,
  TOOLCHAIN_VERSION_PATTERN,
  scriptUsesNativeBuild,
  createReleaseBuildMatrices
};
