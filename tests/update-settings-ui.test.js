'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '..', 'src', 'update-settings.js'), 'utf8');

test('Suite Update settings lists exactly the ten approved standalone products', () => {
  const match = source.match(/const standaloneProducts = \[([\s\S]*?)\];/);
  assert.ok(match, 'Update settings must declare its standalone product list');
  const names = [...match[1].matchAll(/'([^']+)'/g)].map(item => item[1]);
  assert.deepEqual(names, [
    'Brightdesk Pages',
    'Brightdesk Sheets',
    'Brightdesk Decks',
    'Brightdesk Notes',
    'Brightdesk Database',
    'Brightdesk Forms',
    'Brightdesk Lists',
    'Brightdesk Planner',
    'Brightdesk To Do',
    'Brightdesk Workspace'
  ]);
});

test('Suite update controls never claim to update standalone products', () => {
  assert.match(source, /The update controls above check and update the Brightdesk Office Suite installation only/);
  assert.match(source, /Each standalone application needs its own verified release and update feed/);
  assert.match(source, /No standalone application is reported as up to date/);
});
