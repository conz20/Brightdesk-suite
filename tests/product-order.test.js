'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const policy = require('../src/app-setup-policy');
const catalog = require('../src/app-catalog');

const expectedIds = ['pages', 'sheets', 'slides', 'notes', 'database', 'forms', 'lists', 'planner', 'todo', 'loop'];
const expectedNames = [
  'Brightdesk Pages', 'Brightdesk Sheets', 'Brightdesk Decks', 'Brightdesk Notes',
  'Brightdesk Database', 'Brightdesk Forms', 'Brightdesk Lists', 'Brightdesk Planner',
  'Brightdesk To Do', 'Brightdesk Workspace'
];

test('Home and Apps catalogue always use the fixed Brightdesk product order', () => {
  const shuffled = [...catalog].reverse();
  assert.deepEqual(policy.orderProductCatalog(shuffled).map(item => item.id), expectedIds);
  assert.deepEqual(policy.orderProductCatalog(shuffled).map(item => item.name), expectedNames);
});

test('Switch product navigation ignores saved installation order', () => {
  const result = policy.getNavigationProducts([...catalog].reverse(), [...expectedIds].reverse(), [], null, false);
  assert.deepEqual(result.map(item => item.id), expectedIds);
  assert.deepEqual(result.map(item => item.name), expectedNames);
});

test('restored saved application selections are normalized to canonical order', () => {
  const restored = policy.resolveAppSetup({ schemaVersion: 2, installedApps: [...expectedIds].reverse() }, null, [...expectedIds].reverse());
  assert.deepEqual(restored.installedApps, expectedIds);
});

test('new selections and removals preserve the canonical product order', () => {
  assert.deepEqual(policy.orderProductIds(['loop', 'pages', 'notes', 'sheets']), ['pages', 'sheets', 'notes', 'loop']);
  const removed = policy.removeAppSelection(['loop', 'todo', 'planner', 'pages', 'notes'], [], 'planner', 'planner', expectedIds);
  assert.deepEqual(removed.installedApps, ['pages', 'notes', 'todo', 'loop']);
  assert.equal(removed.activeAppId, 'pages');
});

test('Home artwork presents all ten full Brightdesk product names in the approved order', () => {
  const svg = fs.readFileSync(path.join(__dirname, '..', 'assets', 'product-experience', 'brightdesk-home.svg'), 'utf8');
  const labels = [...svg.matchAll(/<text[^>]*font-size="16"[^>]*>(Brightdesk (?:Pages|Sheets|Decks|Notes|Database|Forms|Lists|Planner|To Do|Workspace))<\/text>/g)].map(match => match[1]);
  assert.deepEqual(labels, expectedNames);
});

test('live Home and navigation use the canonical ordered catalogue', () => {
  const app = fs.readFileSync(path.join(__dirname, '..', 'src', 'app.js'), 'utf8');
  assert.ok(app.includes('const catalog = orderProductCatalog(fullCatalog);'));
  assert.ok(app.includes('getNavigationProducts(installableCatalog, state.installedApps, state.hiddenProducts'));
  assert.ok(app.includes('state.installedApps = orderProductIds([...state.installedApps, id])'));
});
