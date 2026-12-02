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

test('root and embedded developer bootstrap fallbacks use the current Node.js LTS patch', () => {
  const files = [
    'scripts/setup/bootstrap-dev.js',
    ...products.map((product) => product + '/scripts/setup/bootstrap-dev.js')
  ];
  for (const file of files) {
    const source = read(file);
    const productManifest = JSON.parse(read(file.startsWith('Brightdesk-') ? file.split('/')[0] + '/package.json' : 'package.json'));
    assert.equal(productManifest.engines.node, '26.13.1', file + ' package manifest must use the current Node.js LTS patch');
    const manifestPath = file.startsWith('Brightdesk-') ? file.split('/')[0] + '/package.json' : 'package.json';
    const manifest = JSON.parse(read(manifestPath));
    assert.equal(manifest.engines.node, '26.13.1', file + ' package manifest must use current Node.js LTS');
    assert.equal(manifest.devDependencies.electron, '45.5.0', file + ' package manifest must use the current stable Electron release');
    assert.equal(manifest.devDependencies['electron-builder'], '26.18.1', file + ' package manifest must use the approved current builder version');
    assert.match(source, /const expectedNode = manifest\\.engines && manifest\\.engines\\.node;/, file + ' must read Node.js from the manifest');
    assert.match(source, /process\\.versions\\.node !== expectedNode/, file + ' must enforce the manifest runtime');
    assert.match(source, /process\\.versions\\.node !== expectedNode/, file + ' must enforce the package manifest Node.js version');
    assert.doesNotMatch(source, /24\.22\.2/, file + ' must not retain the superseded Node.js pin');
    assert.match(source, /run\('npm', \['ci',/, file + ' must keep the locked dependency installation');
  }
});

test('all ten embedded product repository guides use the current Node.js LTS patch', () => {
  for (const product of products) {
    const file = product + '/docs/PRODUCT-REPOSITORIES.md';
    const source = read(file);
    assert.match(source, /Node\.js 26\.13\.1/, file + ' must name the current Node.js version');
    assert.doesNotMatch(source, /Node\.js 24\.22\.2/, file + ' must not teach the superseded version');
  }
});

test('the remaining embedded development containers use the current Node.js LTS patch', () => {
  for (const file of [
    'Brightdesk-Database/.devcontainer/Dockerfile',
    'Brightdesk-Workspace/.devcontainer/Dockerfile'
  ]) {
    assert.match(read(file), /^FROM node:26\.13\.1-bookworm/m, file + ' must pin the current Node.js image');
  }
});

test('the Rust integration guide names the current pinned Rust toolchain', () => {
  const source = read('docs/RUST_ENGINE_INTEGRATION.md');
  assert.match(source, /Rust toolchain is pinned to 1\.100\.1/);
  assert.doesNotMatch(source, /1\.99\.1/);
});
