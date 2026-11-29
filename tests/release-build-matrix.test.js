'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  PRODUCT_REPOSITORIES
} = require('../src/product-release-manifest');
const {
  createReleaseBuildMatrices,
  scriptUsesNativeBuild
} = require('../src/release/build-matrix');

const SHA = 'a'.repeat(40);
const REQUIRED_SCRIPTS = {
  'check:node': 'node scripts/check-node24.js',
  'lock:verify': 'node scripts/verify-lockfile.js',
  'verify:licenses': 'node scripts/verify-licenses.js',
  test: 'node --test',
  'release:preflight': 'node scripts/release-preflight.js'
};

function scriptsForProduct(productId, style = 'product') {
  const scripts = { ...REQUIRED_SCRIPTS };
  for (const platform of ['win', 'mac', 'linux']) {
    const distPrefix = style === 'desktop' ? 'dist:desktop:' : 'dist:product:';
    const verifyPrefix = style === 'desktop' ? 'verify:desktop:' : 'verify:product:';
    scripts[distPrefix + platform] = 'node scripts/build-app.js ' + productId + ' ' + platform;
    scripts[verifyPrefix + platform] = 'node scripts/verify-standalone-apps.js ' + platform;
  }
  return scripts;
}

function suitePackage() {
  return {
    version: '0.1.0',
    engines: { node: '24.22.2' },
    scripts: {
      ...REQUIRED_SCRIPTS,
      'native:build': 'node scripts/build-native.js',
      'dist:win': 'npm run native:build && electron-builder --win nsis',
      'dist:mac': 'npm run native:build && electron-builder --mac dmg pkg zip',
      'dist:linux': 'npm run native:build && electron-builder --linux AppImage deb',
      'release:verify:win': 'node scripts/verify-release-artifacts.js win',
      'release:verify:mac': 'node scripts/verify-release-artifacts.js mac',
      'release:verify:linux': 'node scripts/verify-release-artifacts.js linux'
    }
  };
}

function productFixtures() {
  return Object.entries(PRODUCT_REPOSITORIES).map(([productId, sourceRepository], index) => {
    const desktopProducts = new Set(['pages', 'lists', 'planner', 'todo', 'loop']);
    const style = desktopProducts.has(productId) ? 'desktop' : 'product';
    const hasNativeEngine = ['lists', 'planner', 'todo', 'loop'].includes(productId);
    const scripts = scriptsForProduct(productId, style);
    if (hasNativeEngine) scripts['native:build'] = 'node scripts/build-native.js';
    return {
      productId,
      sourceRepository,
      defaultBranch: 'main',
      sourceCommit: (index + 1).toString(16).padStart(40, '0'),
      packageJson: {
        version: '0.1.0',
        engines: {
          node: ({
            pages: '24.22.3',
            sheets: '24.22.3',
            slides: '24.22.3',
            notes: '24.22.2',
            database: '24.22.3',
            forms: '24.22.3',
            lists: '24.22.2',
            planner: '24.22.2',
            todo: '24.22.2',
            loop: '24.22.3'
          })[productId]
        },
        scripts
      },
      rustVersion: hasNativeEngine ? '1.99.1' : null
    };
  });
}

test('creates an exact 11-project and 33-build matrix from pinned source commits', () => {
  const result = createReleaseBuildMatrices({
    owner: 'conz20',
    suiteCommit: SHA,
    suitePackageJson: suitePackage(),
    suiteRustVersion: '1.100.1',
    productSources: productFixtures()
  });

  assert.equal(result.projects.length, 11);
  assert.equal(result.builds.length, 33);
  assert.equal(result.version, '0.1.0');
  assert.equal(result.projects.find(item => item.productId === 'suite').sourceCommit, SHA);
  assert.equal(new Set(result.builds.map(item => item.artifactName)).size, 33);
  assert.equal(result.builds.filter(item => item.platform === 'win').length, 11);
  assert.equal(result.builds.filter(item => item.platform === 'mac').length, 11);
  assert.equal(result.builds.filter(item => item.platform === 'linux').length, 11);
  assert.ok(result.builds.filter(item => item.platform === 'win').every(item => item.runner === 'windows-latest'));
  assert.ok(result.builds.filter(item => item.platform === 'mac').every(item => item.runner === 'macos-latest'));
  assert.ok(result.builds.filter(item => item.platform === 'linux').every(item => item.runner === 'ubuntu-latest'));
});

test('selects each repository’s declared installer and verification scripts', () => {
  const result = createReleaseBuildMatrices({
    owner: 'conz20',
    suiteCommit: SHA,
    suitePackageJson: suitePackage(),
    suiteRustVersion: '1.100.1',
    productSources: productFixtures()
  });

  const page = result.builds.find(item => item.productId === 'pages' && item.platform === 'win');
  const sheets = result.builds.find(item => item.productId === 'sheets' && item.platform === 'win');
  const suite = result.builds.find(item => item.productId === 'suite' && item.platform === 'mac');

  assert.equal(page.buildScript, 'dist:desktop:win');
  assert.equal(page.verifyScript, 'verify:desktop:win');
  assert.equal(sheets.buildScript, 'dist:product:win');
  assert.equal(sheets.verifyScript, 'verify:product:win');
  assert.equal(suite.buildScript, 'dist:mac');
  assert.equal(suite.verifyScript, 'release:verify:mac');
});

test('preserves the exact Node and Rust toolchain versions declared by each source', () => {
  const result = createReleaseBuildMatrices({
    owner: 'conz20',
    suiteCommit: SHA,
    suitePackageJson: suitePackage(),
    suiteRustVersion: '1.100.1',
    productSources: productFixtures()
  });

  const lists = result.builds.find(item => item.productId === 'lists' && item.platform === 'linux');
  const pages = result.builds.find(item => item.productId === 'pages' && item.platform === 'linux');
  const suite = result.builds.find(item => item.productId === 'suite' && item.platform === 'linux');

  assert.equal(lists.nodeVersion, '24.22.2');
  assert.equal(lists.rustVersion, '1.99.1');
  assert.equal(lists.hasNativeEngine, true);
  assert.equal(lists.requiresRustForBuild, true);
  assert.equal(lists.runNativeBuildSeparately, true);
  assert.equal(pages.nodeVersion, '24.22.3');
  assert.equal(pages.rustVersion, null);
  assert.equal(pages.hasNativeEngine, false);
  assert.equal(pages.requiresRustForBuild, false);
  assert.equal(suite.rustVersion, '1.100.1');
  assert.equal(suite.hasNativeEngine, true);
  assert.equal(suite.requiresRustForBuild, true);
});

test('rejects a missing product repository or duplicate product source', () => {
  const fixtures = productFixtures();
  assert.throws(() => createReleaseBuildMatrices({
    owner: 'conz20',
    suiteCommit: SHA,
    suitePackageJson: suitePackage(),
    suiteRustVersion: '1.100.1',
    productSources: fixtures.slice(1)
  }), /all ten approved product repositories/);

  assert.throws(() => createReleaseBuildMatrices({
    owner: 'conz20',
    suiteCommit: SHA,
    suitePackageJson: suitePackage(),
    suiteRustVersion: '1.100.1',
    productSources: [...fixtures, fixtures[0]]
  }), /duplicate product repository/);
});

test('rejects product versions that do not match the Suite release version', () => {
  const fixtures = productFixtures();
  fixtures[0].packageJson.version = '0.2.0';
  assert.throws(() => createReleaseBuildMatrices({
    owner: 'conz20',
    suiteCommit: SHA,
    suitePackageJson: suitePackage(),
    suiteRustVersion: '1.100.1',
    productSources: fixtures
  }), /must match Suite version/);
});

test('rejects invalid source commits, Node pins, Rust pins and missing scripts', () => {
  const invalidSha = productFixtures();
  invalidSha[0].sourceCommit = 'main';
  assert.throws(() => createReleaseBuildMatrices({
    owner: 'conz20',
    suiteCommit: SHA,
    suitePackageJson: suitePackage(),
    suiteRustVersion: '1.100.1',
    productSources: invalidSha
  }), /exact 40-character source commit/);

  const invalidNode = productFixtures();
  invalidNode[0].packageJson.engines.node = '^24';
  assert.throws(() => createReleaseBuildMatrices({
    owner: 'conz20',
    suiteCommit: SHA,
    suitePackageJson: suitePackage(),
    suiteRustVersion: '1.100.1',
    productSources: invalidNode
  }), /exact Node.js 24 patch version/);

  const missingRust = productFixtures();
  missingRust.find(item => item.productId === 'lists').rustVersion = null;
  assert.throws(() => createReleaseBuildMatrices({
    owner: 'conz20',
    suiteCommit: SHA,
    suitePackageJson: suitePackage(),
    suiteRustVersion: '1.100.1',
    productSources: missingRust
  }), /pinned rust-toolchain.toml/);

  const missingBuildScript = productFixtures();
  delete missingBuildScript[0].packageJson.scripts['dist:desktop:win'];
  assert.throws(() => createReleaseBuildMatrices({
    owner: 'conz20',
    suiteCommit: SHA,
    suitePackageJson: suitePackage(),
    suiteRustVersion: '1.100.1',
    productSources: missingBuildScript
  }), /installer build and verification scripts/);
});

test('detects Rust build dependencies through nested npm run scripts', () => {
  assert.equal(scriptUsesNativeBuild({
    'dist:desktop:win': 'npm run dist:win',
    'dist:win': 'npm run native:build && npm run verify:licenses',
    'native:build': 'node scripts/build-native.js'
  }, 'dist:desktop:win'), true);
  assert.equal(scriptUsesNativeBuild({
    'dist:product:win': 'node scripts/build-app.js pages win'
  }, 'dist:product:win'), false);
});
