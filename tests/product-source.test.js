'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const {
  PRODUCT_SOURCE_FOLDERS,
  getProductSourceDirectory,
  resolveProductRendererPath
} = require('../src/product-source');

const products = {
  pages: 'Brightdesk-Pages',
  sheets: 'Brightdesk-Sheets',
  slides: 'Brightdesk-Decks',
  notes: 'Brightdesk-Notes',
  database: 'Brightdesk-Database',
  forms: 'Brightdesk-Forms',
  lists: 'Brightdesk-Lists',
  planner: 'Brightdesk-Planner',
  todo: 'Brightdesk-To-Do',
  loop: 'Brightdesk-Workspace'
};

test('all ten approved application identifiers map to their standalone source folders', () => {
  assert.deepEqual(PRODUCT_SOURCE_FOLDERS, products);
  for (const [id, folder] of Object.entries(products)) {
    assert.equal(getProductSourceDirectory(id, { repositoryRoot: '/suite' }), path.join('/suite', folder));
  }
});

test('Suite product windows load the product-owned renderer when its source is present', () => {
  for (const [id, folder] of Object.entries(products)) {
    const expected = path.join('/suite', folder, 'src', 'index.html');
    const actual = resolveProductRendererPath(id, {
      repositoryRoot: '/suite',
      srcDirectory: '/suite/src',
      exists: candidate => candidate === expected
    });
    assert.equal(actual, expected, id);
  }
});

test('missing private or uninitialised submodules retain the safe Suite renderer fallback', () => {
  for (const id of Object.keys(products)) {
    const actual = resolveProductRendererPath(id, {
      repositoryRoot: '/suite',
      srcDirectory: '/suite/src',
      exists: () => false
    });
    assert.equal(actual, '/suite/src/index.html', id);
  }
});

test('unknown application identifiers cannot select an arbitrary source directory', () => {
  assert.equal(getProductSourceDirectory('../Notes', { repositoryRoot: '/suite' }), null);
  assert.equal(resolveProductRendererPath('unapproved', {
    repositoryRoot: '/suite',
    srcDirectory: '/suite/src',
    exists: () => true
  }), '/suite/src/index.html');
});
