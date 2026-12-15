'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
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
const canonicalOwner = 'conz20';
const legacyOwner = ['connor', 'molloy12'].join('');

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

test('Suite uses ten numbered submodule paths in approved product order', () => {
  const gitmodules = read('.gitmodules');
  const entries = [...gitmodules.matchAll(/^\[submodule "([^"]+)"\]\n\tpath = ([^\n]+)\n\turl = https:\/\/github\.com\/conz20\/([^\n]+)\.git\n\tbranch = main$/gm)]
    .map(match => ({ name: match[1], path: match[2], repo: match[3] }));

  assert.equal(entries.length, 10);
  assert.deepEqual(entries.map(entry => entry.name), folders);
  assert.deepEqual(entries.map(entry => entry.path), folders);
  assert.deepEqual(entries.map(entry => entry.repo), repositories);
  assert.deepEqual([...folders].sort(), folders);
  assert.ok(!gitmodules.includes(legacyOwner), 'submodule URLs must use the canonical GitHub owner');
});

test('product source guide documents numbered paths and unchanged remote repository URLs', () => {
  const guide = read('docs/PRODUCT-SOURCE-REPOSITORIES.md');
  for (const folder of folders) assert.ok(guide.includes(folder), `guide missing ${folder}`);
  for (const repository of repositories) assert.ok(guide.includes(`https://github.com/${canonicalOwner}/${repository}`));
});

test('Suite architecture documents use canonical Brightdesk GitHub links', () => {
  for (const file of [
    'README.md',
    'README-START-HERE.md',
    'docs/DEVELOPER_ECOSYSTEM_ARCHITECTURE.md',
    'docs/REFERENCE_PRODUCT_INTEGRATION_MAP.md',
    'docs/RUST_ENGINE_INTEGRATION.md'
  ]) {
    const content = read(file);
    assert.ok(!content.includes(legacyOwner), file + ' contains a stale account reference');
    assert.ok(content.includes(`github.com/${canonicalOwner}/`), file + ' must use canonical Brightdesk repository links');
  }
});
