'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const products = [
  'Brightdesk-Pages',
  'Brightdesk-Sheets',
  'Brightdesk-Decks',
  'Brightdesk-Notes',
  'Brightdesk-Database',
  'Brightdesk-Forms',
  'Brightdesk-Lists',
  'Brightdesk-Planner',
  'Brightdesk-To-Do',
  'Brightdesk-Workspace'
];
const canonicalOwner = 'conz20';
const legacyOwner = ['connor', 'molloy12'].join('');

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

test('Suite tracks exactly the ten standalone product repositories as main-branch submodules', () => {
  const gitmodules = read('.gitmodules');
  const entries = [...gitmodules.matchAll(/^\[submodule "([^"]+)"\]\n\tpath = ([^\n]+)\n\turl = https:\/\/github\.com\/conz20\/([^\n]+)\.git\n\tbranch = main$/gm)]
    .map(match => ({ name: match[1], path: match[2], repo: match[3] }));

  assert.equal(entries.length, 10);
  assert.deepEqual(entries.map(entry => entry.name), products);
  assert.deepEqual(entries.map(entry => entry.path), products);
  assert.deepEqual(entries.map(entry => entry.repo), products);
  assert.ok(!gitmodules.includes(legacyOwner), 'submodule URLs must use the canonical GitHub owner');
});

test('product source documentation and updater cover the exact ten repositories', () => {
  const guide = read('docs/PRODUCT-SOURCE-REPOSITORIES.md');
  const updater = read('scripts/update-product-repositories.sh');
  for (const product of products) {
    assert.ok(guide.includes(product), guide + ' must document ' + product);
    assert.ok(updater.includes(product), updater + ' must update ' + product);
  }
  assert.match(updater, /git submodule update --remote --checkout/);
  assert.match(updater, /git add --/);
  assert.match(updater, /status --porcelain/);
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
