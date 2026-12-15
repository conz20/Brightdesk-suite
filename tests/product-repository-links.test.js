'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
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

test('Suite root folder names sort into the approved product order and link to matching repositories', () => {
  const gitmodules = fs.readFileSync(path.join(root, '.gitmodules'), 'utf8');
  const sections = [...gitmodules.matchAll(/^\[submodule "([^"]+)"\]\n\tpath = ([^\n]+)\n\turl = https:\/\/github\.com\/conz20\/([^\n]+)\.git\n\tbranch = main$/gm)];
  assert.deepEqual(sections.map(match => match[1]), folders);
  assert.deepEqual(sections.map(match => match[2]), folders);
  assert.deepEqual(sections.map(match => match[3]), repositories);
  assert.deepEqual([...folders].sort(), folders, 'numbered folder names must preserve visible GitHub root order');
});

test('Suite updater retains the ten numbered checkout paths', () => {
  const updater = fs.readFileSync(path.join(root, 'scripts', 'update-product-repositories.sh'), 'utf8');
  for (const folder of folders) assert.ok(updater.includes(folder), `updater missing ${folder}`);
  assert.match(updater, /git submodule update --remote --checkout/);
  assert.match(updater, /git add --/);
  assert.match(updater, /status --porcelain/);
});
