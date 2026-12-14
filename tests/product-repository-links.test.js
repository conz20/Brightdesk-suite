'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const names = [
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

test('Suite links exactly the ten approved standalone source repositories', () => {
  const gitmodules = fs.readFileSync(path.join(root, '.gitmodules'), 'utf8');
  const sections = [...gitmodules.matchAll(/^\[submodule "([^"]+)"\]\n\tpath = ([^\n]+)\n\turl = https:\/\/github\.com\/conz20\/([^\n]+)\.git\n\tbranch = main$/gm)];
  assert.deepEqual(sections.map(match => match[1]), names);
  assert.deepEqual(sections.map(match => match[2]), names);
  assert.deepEqual(sections.map(match => match[3]), names);
});

test('Suite provides a safe command to update the ten pinned product commits', () => {
  const script = fs.readFileSync(path.join(root, 'scripts', 'update-product-repositories.sh'), 'utf8');
  for (const name of names) assert.match(script, new RegExp('\\b' + name + '\\b'));
  assert.match(script, /git submodule update --remote --checkout/);
  assert.match(script, /git add --/);
  assert.match(script, /status --porcelain/);
});
