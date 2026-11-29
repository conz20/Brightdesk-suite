'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const products = [
  'Pages', 'Sheets', 'Decks', 'Notes', 'Database',
  'Forms', 'Lists', 'Planner', 'To-Do', 'Workspace',
];
const canonicalOwner = 'conz20';
const legacyOwner = ['connor', 'molloy12'].join('');

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

test('all embedded product copies use the canonical Brightdesk GitHub owner', () => {
  const paths = [
    'README.md',
    'REPOSITORY_INFO.md',
    'src/standalone-downloads.js',
    'scripts/create-app-repository-seeds.js',
    'tests/cleanup-actions-artifacts.test.js',
    'tests/standalone-downloads.test.js',
  ];

  for (const product of products) {
    for (const relativePath of paths) {
      const file = `Brightdesk-${product}/${relativePath}`;
      const content = read(file);
      assert.ok(!content.includes(legacyOwner), `${file} contains a stale account reference`);
      if (relativePath === 'src/standalone-downloads.js' ||
          relativePath === 'tests/standalone-downloads.test.js') {
        assert.ok(content.includes(`github.com/${canonicalOwner}/Brightdesk-suite/releases/latest/download`),
          `${file} must target the canonical Suite release location`);
      } else if (relativePath === 'tests/cleanup-actions-artifacts.test.js') {
        assert.ok(content.includes(`${canonicalOwner}/Brightdesk-suite`),
          `${file} must target the canonical Suite repository`);
      } else {
        assert.ok(content.includes(`github.com/${canonicalOwner}/Brightdesk-suite`),
          `${file} must link to the canonical Suite repository`);
      }
    }
  }
});

test('top-level Suite navigation and architecture documents use canonical repository links', () => {
  for (const file of [
    'README-START-HERE.md',
    'docs/DEVELOPER_ECOSYSTEM_ARCHITECTURE.md',
    'docs/REFERENCE_PRODUCT_INTEGRATION_MAP.md',
    'docs/RUST_ENGINE_INTEGRATION.md',
  ]) {
    const content = read(file);
    assert.ok(!content.includes(legacyOwner), `${file} contains a stale account reference`);
    assert.ok(content.includes(`github.com/${canonicalOwner}/`), `${file} must use canonical Brightdesk repository links`);
  }
});
