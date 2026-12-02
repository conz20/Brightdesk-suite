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
const CROSS_SPAWN_712 = {
  version: '7.1.2',
  resolved: 'https://registry.npmjs.org/cross-spawn/-/cross-spawn-7.1.2.tgz',
  integrity: 'sha512-8BPK2r+sKWC8sDinRwLwrFMq2lXTBBwzYYEB9LiCznfMurOi4FOvQflq3XOLGG+HPdMSVpe+k/s96+AtDEOgPg=='
};

test('root and embedded developer bootstrap fallbacks use Node.js 26.14.0 LTS', () => {
  const files = [
    'scripts/setup/bootstrap-dev.js',
    ...products.map((product) => product + '/scripts/setup/bootstrap-dev.js')
  ];
  for (const file of files) {
    const source = read(file);
    assert.match(source, /expectedNode \\|\\| '26\\.14\\.0'/, file + ' must use Node.js 26.14.0 as the fallback');
    assert.doesNotMatch(source, /24\\.22\\./, file + ' must not retain a superseded Node.js 24.x pin');
    assert.match(source, /run\\('npm', \\[\\'ci\\'/, file + ' must keep the locked dependency installation');
  }
});

test('all ten embedded product repository guides use Node.js 26.14.0 LTS', () => {
  for (const product of products) {
    const file = product + '/docs/PRODUCT-REPOSITORIES.md';
    const source = read(file);
    assert.match(source, /Node\\.js 26\\.14\\.0/, file + ' must name Node.js 26.14.0');
    assert.doesNotMatch(source, /Node\\.js 24\\.22\\./, file + ' must not teach a superseded Node.js 24.x version');
  }
});

test('the remaining embedded development containers use Node.js 26.14.0 LTS', () => {
  for (const file of [
    'Brightdesk-Database/.devcontainer/Dockerfile',
    'Brightdesk-Workspace/.devcontainer/Dockerfile'
  ]) {
    assert.match(read(file), /^FROM node:26\\.14\\.0-bookworm/m, file + ' must pin Node.js 26.14.0');
  }
});

test('the Rust integration guide names the current pinned Rust toolchain', () => {
  const source = read('docs/RUST_ENGINE_INTEGRATION.md');
  assert.match(source, /Rust toolchain is pinned to 1\\.100\\.1/);
  assert.doesNotMatch(source, /1\\.99\\.1/);
});

test('all Suite and embedded product locks use the fixed cross-spawn 7.1.2 release', () => {
  for (const file of lockfiles) {
    const lock = JSON.parse(read(file));
    const entry = lock.packages && lock.packages['node_modules/cross-spawn'];
    assert.ok(entry, file + ' must lock cross-spawn');
    assert.equal(entry.version, CROSS_SPAWN_712.version, file + ' must use cross-spawn 7.1.2');
    assert.equal(entry.resolved, CROSS_SPAWN_712.resolved, file + ' must resolve the official 7.1.2 tarball');
    assert.equal(entry.integrity, CROSS_SPAWN_712.integrity, file + ' must use the verified 7.1.2 integrity');
  }
});

test('all Suite and embedded product locks retain electron-updater exact runtime 9.7.0 beside Builder 9.7.1', () => {
  for (const file of lockfiles) {
    const lock = JSON.parse(read(file));
    const updater = lock.packages && lock.packages['node_modules/electron-updater'];
    assert.equal(updater && updater.dependencies && updater.dependencies['builder-util-runtime'], '9.7.0', file + ' must preserve electron-updater’s exact runtime requirement');
    const nested = lock.packages['node_modules/electron-updater/node_modules/builder-util-runtime'];
    assert.equal(nested && nested.version, '9.7.0', file + ' must lock the nested runtime required by electron-updater');
    assert.equal(lock.packages['node_modules/builder-util-runtime'].version, '9.7.1', file + ' must retain the newer Builder runtime at the root');
  }
});
