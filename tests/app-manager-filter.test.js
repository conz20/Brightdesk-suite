'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { filterAppCatalogue, sortAppCatalogue, getAppManagerViewState } = require('../src/app-manager-filter');

const products = [
  { id: 'pages', name: 'Brightdesk Pages', subtitle: 'Documents and writing', description: 'Create reports.' },
  { id: 'sheets', name: 'Brightdesk Sheets', subtitle: 'Spreadsheets and data', description: 'Work with formulas.' },
  { id: 'notes', name: 'Brightdesk Notes', subtitle: 'Notes and notebooks', description: 'Capture ideas.' }
];

const options = {
  suiteProductIds: ['pages', 'notes'],
  installations: {
    pages: { installed: true, version: '0.1.0' },
    sheets: { installed: false, version: null },
    notes: { installed: null, version: null }
  },
  updateAvailableIds: ['pages']
};

test('search matches product names, descriptions and subtitles without case sensitivity', () => {
  assert.deepEqual(filterAppCatalogue(products, { ...options, query: '  FORMULAS ' }).map(item => item.id), ['sheets']);
  assert.deepEqual(filterAppCatalogue(products, { ...options, query: 'BRIGHTDESK' }).map(item => item.id), ['pages', 'sheets', 'notes']);
});

test('In Suite filter is independent from standalone operating-system installation', () => {
  assert.deepEqual(filterAppCatalogue(products, { ...options, filter: 'in-suite' }).map(item => item.id), ['pages', 'notes']);
});

test('standalone installation filters distinguish installed, not installed and unknown', () => {
  assert.deepEqual(filterAppCatalogue(products, { ...options, filter: 'standalone-installed' }).map(item => item.id), ['pages']);
  assert.deepEqual(filterAppCatalogue(products, { ...options, filter: 'not-installed' }).map(item => item.id), ['sheets']);
  assert.deepEqual(filterAppCatalogue(products, { ...options, filter: 'unknown' }).map(item => item.id), ['notes']);
});

test('update filter shows only products with a confirmed installed update', () => {
  assert.deepEqual(filterAppCatalogue(products, { ...options, filter: 'updates-available' }).map(item => item.id), ['pages']);
});

test('products without an installation record remain in the unknown state', () => {
  assert.deepEqual(filterAppCatalogue(products, { ...options, installations: {} , filter: 'unknown' }).map(item => item.id), ['pages', 'sheets', 'notes']);
});

test('unsupported filters and invalid catalogues safely return no products', () => {
  assert.deepEqual(filterAppCatalogue(products, { ...options, filter: 'not-a-filter' }), []);
  assert.deepEqual(filterAppCatalogue(null, options), []);
});


test('sorts product names alphabetically in either direction without changing the source list', () => {
  const input = [products[0], products[1], products[2]];
  assert.deepEqual(sortAppCatalogue(input, { sort: 'name-asc' }).map(item => item.id), ['notes', 'pages', 'sheets']);
  assert.deepEqual(sortAppCatalogue(input, { sort: 'name-desc' }).map(item => item.id), ['sheets', 'pages', 'notes']);
  assert.deepEqual(input.map(item => item.id), ['pages', 'sheets', 'notes']);
});

test('prioritises Suite membership while preserving the original order of ties', () => {
  assert.deepEqual(sortAppCatalogue(products, { sort: 'in-suite-first', suiteProductIds: ['pages', 'notes'] }).map(item => item.id), ['pages', 'notes', 'sheets']);
});

test('prioritises only confirmed standalone installations', () => {
  assert.deepEqual(sortAppCatalogue(products, { sort: 'installed-first', installations: options.installations }).map(item => item.id), ['pages', 'sheets', 'notes']);
});

test('prioritises only confirmed signed updates', () => {
  assert.deepEqual(sortAppCatalogue(products, { sort: 'updates-first', updateAvailableIds: ['pages'] }).map(item => item.id), ['pages', 'sheets', 'notes']);
});

test('returns an unchanged copy for recommended order and rejects invalid sort modes', () => {
  assert.deepEqual(sortAppCatalogue(products, { sort: 'default' }), products);
  assert.notEqual(sortAppCatalogue(products), products);
  assert.deepEqual(sortAppCatalogue(products, { sort: 'unknown-sort' }), []);
});
test('Home clears Apps filters and remains a full card grid', () => {
  assert.deepEqual(
    getAppManagerViewState({ view: 'home', query: 'Pages', filter: 'updates-available', sort: 'name-desc', layout: 'list' }),
    { query: '', filter: 'all', sort: 'default', layout: 'grid', controlsVisible: false }
  );
});

test('Apps view retains its selected search, filter, sort and layout', () => {
  assert.deepEqual(
    getAppManagerViewState({ view: 'manager', query: 'Pages', filter: 'in-suite', sort: 'name-asc', layout: 'list' }),
    { query: 'Pages', filter: 'in-suite', sort: 'name-asc', layout: 'list', controlsVisible: true }
  );
});

