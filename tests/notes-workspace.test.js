'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { buildPageTree } = require('../src/notes-workspace');

test('Notes page hierarchy nests child pages under their selected parent', () => {
  const tree = buildPageTree([
    { id: 'root', parentId: null, title: 'Notebook page' },
    { id: 'child', parentId: 'root', title: 'Subpage' },
    { id: 'grandchild', parentId: 'child', title: 'Nested subpage' }
  ]);
  assert.equal(tree.length, 1);
  assert.equal(tree[0].page.id, 'root');
  assert.equal(tree[0].children[0].page.id, 'child');
  assert.equal(tree[0].children[0].children[0].page.id, 'grandchild');
});

test('Notes hierarchy keeps pages with missing parents visible at the root', () => {
  const tree = buildPageTree([
    { id: 'orphan', parentId: 'missing', title: 'Recovered page' },
    { id: 'root', parentId: null, title: 'Existing page' }
  ]);
  assert.deepEqual(tree.map(node => node.page.id), ['orphan', 'root']);
});

test('Notes hierarchy does not hide pages that form a parent cycle', () => {
  const tree = buildPageTree([
    { id: 'first', parentId: 'second', title: 'First' },
    { id: 'second', parentId: 'first', title: 'Second' }
  ]);
  assert.deepEqual(tree.map(node => node.page.id), ['first', 'second']);
});
