'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { filterAppCatalogue } = require('../src/app-manager-filter');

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
