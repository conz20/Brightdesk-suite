'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = relativePath => fs.readFileSync(path.join(root, relativePath), 'utf8');
const repositories = [
  'Brightdesk-Pages',
  'Brightdesk-Sheets',
  'Brightdesk-Decks',
  'Brightdesk-Notes',
  'Brightdesk-Database',
  'Brightdesk-Forms',
  'Brightdesk-Lists',
  'Brightdesk-Planner',
  'Brightdesk-To-Do',
  'Brightdesk-Workspace',
];
const folders = [
  '01-Brightdesk-Pages',
  '02-Brightdesk-Sheets',
  '03-Brightdesk-Decks',
  '04-Brightdesk-Notes',
  '05-Brightdesk-Database',
  '06-Brightdesk-Forms',
  '07-Brightdesk-Lists',
  '08-Brightdesk-Planner',
  '09-Brightdesk-To-Do',
  '10-Brightdesk-Workspace',
];

test('integrated Suite manifest uses the approved stable and security-fixed dependencies', () => {
  const manifest = JSON.parse(read('package.json'));
  assert.equal(manifest.engines.node, '26.14.0');
  assert.equal(manifest.dependencies['fast-xml-parser'], '5.12.1');
  assert.equal(manifest.dependencies.mammoth, '1.13.0');
  assert.equal(manifest.overrides['cross-spawn'], '7.1.2');
  assert.equal(manifest.overrides.exceljs.uuid, '11.1.1');
  assert.equal(manifest.overrides['app-builder-lib'].minimatch, '11.0.10');
  assert.equal(manifest.overrides.tar, '8.0.4');
});

test('all ten standalone repositories are linked, without treating their independent lockfiles as Suite dependencies', () => {
  const gitmodules = read('.gitmodules');
  for (let index = 0; index < repositories.length; index++) {
    const folder = folders[index];
    const repository = repositories[index];
    assert.ok(gitmodules.includes(`[submodule "${folder}"]`));
    assert.ok(gitmodules.includes(`path = ${folder}`));
    assert.ok(gitmodules.includes(`url = https://github.com/conz20/${repository}.git`));
  }
  assert.deepEqual([...folders].sort(), folders, 'numbered checkout paths must sort in approved order');
  const guide = read('docs/PRODUCT-SOURCE-REPOSITORIES.md');
  assert.ok(guide.includes('Each numbered product directory contains its own complete `src/` renderer'));
  assert.match(guide, /The Suite installer packages all ten product renderer source folders/);
  assert.ok(guide.includes('A single-app installer packages only its selected product renderer'));
  assert.match(guide, /does not itself rebuild or install an application/i);
});

test('integrated Suite lock uses the patched dependency versions', () => {
  const lock = JSON.parse(read('package-lock.json'));
  const packages = lock.packages || {};
  assert.equal(packages['node_modules/cross-spawn']?.version, '7.1.2');
  assert.equal(packages['node_modules/fast-xml-parser']?.version, '5.12.1');
  assert.equal(packages['node_modules/uuid']?.version, '11.1.1');
  assert.equal(packages['node_modules/tar']?.version, '8.0.4');
  assert.equal(packages['node_modules/mammoth']?.version, '1.13.0');
  assert.ok(Object.entries(packages).some(([name, entry]) =>
    (name === 'node_modules/minimatch' || name.endsWith('/node_modules/minimatch')) &&
    entry.version === '11.0.10'
  ));
  assert.equal(packages['node_modules/builder-util-runtime']?.version, '9.7.1');
  const updater = packages['node_modules/electron-updater'];
  const nestedRuntime = packages['node_modules/electron-updater/node_modules/builder-util-runtime']?.version;
  const effectiveRuntime = nestedRuntime || packages['node_modules/builder-util-runtime']?.version;
  assert.equal(effectiveRuntime, updater?.dependencies?.['builder-util-runtime']);
});

test('integrated Suite Node.js and Rust pins are consistent across CI and setup documentation', () => {
  assert.equal(read('.nvmrc').trim(), '26.14.0');
  assert.equal(read('.node-version').trim(), '26.14.0');
  assert.match(read('scripts/setup/bootstrap-dev.js'), /26\.14\.0/);
  assert.match(read('AGENTS.md'), /exactly Node\.js \*\*26\.14\.0 LTS\*\*/);
  assert.match(read('docs/RUST_ENGINE_INTEGRATION.md'), /1\.100\.1/);
  const workflowFiles = fs.readdirSync(path.join(root, '.github', 'workflows'))
    .filter(file => /\.ya?ml$/i.test(file))
    .map(file => read('.github/workflows/' + file));
  assert.ok(workflowFiles.some(source => /node-version:\s*['"]?26\.14\.0/.test(source)));
  assert.ok(workflowFiles.some(source => /toolchain:\s*1\.100\.1/.test(source)));
});
