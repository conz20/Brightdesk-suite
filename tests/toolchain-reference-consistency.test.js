'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (relativePath) => fs.readFileSync(path.join(root, relativePath), 'utf8');
const products = [
  'Brightdesk-Database',
  'Brightdesk-Decks',
  'Brightdesk-Forms',
  'Brightdesk-Lists',
  'Brightdesk-Notes',
  'Brightdesk-Pages',
  'Brightdesk-Planner',
  'Brightdesk-Sheets',
  'Brightdesk-To-Do',
  'Brightdesk-Workspace'
];
const lockfiles = ['package-lock.json', ...products.map((product) => product + '/package-lock.json')];

test('root and embedded package manifests use the stable and security-fixed dependencies', () => {
  const rootManifest = JSON.parse(read('package.json'));
  assert.equal(rootManifest.engines.node, '26.14.0');
  assert.equal(rootManifest.dependencies['fast-xml-parser'], '5.12.1');
  assert.equal(rootManifest.dependencies.mammoth, '1.13.0');
  assert.equal(rootManifest.overrides['cross-spawn'], '7.1.2');
  assert.equal(rootManifest.overrides.exceljs.uuid, '11.1.1');
  assert.equal(rootManifest.overrides['app-builder-lib'].minimatch, '11.0.10');
  assert.equal(rootManifest.overrides.tar, '8.0.4');

  for (const product of products) {
    const manifest = JSON.parse(read(product + '/package.json'));
    assert.equal(manifest.engines.node, '26.14.0', product + ' must use Node.js 26.14.0');
    assert.equal(manifest.dependencies['fast-xml-parser'], '5.12.1', product + ' must use the patched XML parser');
    assert.equal(manifest.dependencies.mammoth, '1.13.0', product + ' must use the current document importer');
    assert.equal(manifest.overrides['cross-spawn'], '7.1.2', product + ' must pin the fixed Windows process launcher');
    assert.equal(manifest.overrides.exceljs.uuid, '11.1.1', product + ' must pin the fixed UUID dependency');
    assert.equal(manifest.overrides['minimatch@^10.2.5'], '11.0.10', product + ' must pin the patched minimatch range');
    assert.equal(manifest.overrides['minimatch@^9.0.3'], '11.0.10', product + ' must pin the patched minimatch range');
    assert.equal(manifest.overrides.tar, '8.0.4', product + ' must use the patched tar release');
  }
});

test('all Suite and embedded product locks use the patched dependency versions', () => {
  for (const file of lockfiles) {
    const lock = JSON.parse(read(file));
    const packages = lock.packages || {};
    assert.equal(packages['node_modules/cross-spawn']?.version, '7.1.2', file + ' must lock cross-spawn 7.1.2');
    assert.equal(packages['node_modules/fast-xml-parser']?.version, '5.12.1', file + ' must lock fast-xml-parser 5.12.1');
    assert.equal(packages['node_modules/uuid']?.version, '11.1.1', file + ' must lock uuid 11.1.1');
    assert.equal(packages['node_modules/tar']?.version, '8.0.4', file + ' must lock tar 8.0.4');
    assert.equal(packages['node_modules/mammoth']?.version, '1.13.0', file + ' must lock mammoth 1.13.0');
    assert.ok(Object.entries(packages).some(([name, entry]) => (name === 'node_modules/minimatch' || name.endsWith('/node_modules/minimatch')) && entry.version === '11.0.10'), file + ' must include the patched minimatch 11.0.10');
    assert.equal(packages['node_modules/builder-util-runtime']?.version, '9.7.1', file + ' must retain the Builder runtime 9.7.1');
    const updater = packages['node_modules/electron-updater'];
    const nestedRuntime = packages['node_modules/electron-updater/node_modules/builder-util-runtime']?.version;
    const effectiveRuntime = nestedRuntime || packages['node_modules/builder-util-runtime']?.version;
    assert.equal(effectiveRuntime, updater?.dependencies?.['builder-util-runtime'], file + ' must resolve the updater runtime requested by its exact version');
  }
});

test('the stable Node.js and Rust versions are present in CI and setup documentation', () => {
  const nodeFiles = [
    'scripts/setup/bootstrap-dev.js',
    ...products.map((product) => product + '/scripts/setup/bootstrap-dev.js'),
    ...products.map((product) => product + '/docs/PRODUCT-REPOSITORIES.md')
  ];
  for (const file of nodeFiles) {
    const source = read(file);
    assert.match(source, /26\.14\.0/, file + ' must refer to Node.js 26.14.0');
    assert.doesNotMatch(source, /24\.22\./, file + ' must not retain the previous Node.js 24.x pin');
  }
  const rustGuide = read('docs/RUST_ENGINE_INTEGRATION.md');
  assert.match(rustGuide, /Rust toolchain is pinned to 1\.100\.1/);
  assert.doesNotMatch(rustGuide, /1\.99\.1/);
  const workflowFiles = fs.readdirSync(path.join(root, '.github', 'workflows'))
    .filter(file => /\.ya?ml$/i.test(file))
    .map(file => read('.github/workflows/' + file));
  assert.ok(workflowFiles.some(source => /node-version:\s*['"]?26\.14\.0/.test(source)));
  assert.ok(workflowFiles.some(source => /toolchain:\s*1\.100\.1/.test(source)));
});
