'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

test('every static renderer element reference has a matching HTML element', () => {
  const html = read('src/index.html');
  const app = read('src/app.js');
  const htmlIds = new Set([...html.matchAll(/\\bid="([^"]+)"/g)].map(match => match[1]));
  const referencedIds = [...app.matchAll(/\\$\\('([^']+)'\\)/g)].map(match => match[1]);
  const optionalElements = new Set(['formula-input']);
  const missing = [...new Set(referencedIds.filter(id => !htmlIds.has(id) && !optionalElements.has(id)))].sort();

  assert.deepEqual(missing, [], 'renderer selectors must not target missing HTML elements');
  assert.match(app, /const formula = \\$\\('formula-input'\\);\\s*if \\(formula && document\\.activeElement !== formula\\)/);
});

test('the export action is wired and its supported document UI elements exist', () => {
  const html = read('src/index.html');
  const app = read('src/app.js');
  for (const id of ['export-button', 'todo-task-count', 'proofing-status', 'welcome-copy']) {
    assert.match(html, new RegExp('\\\\bid="' + id + '"'));
  }
  assert.match(app, /\\$\\('export-button'\\)\\.addEventListener\\('click',exportCurrent\\)/);
  assert.match(app, /\\$\\('todo-task-count'\\)\\.textContent/);
  assert.match(app, /\\$\\('proofing-status'\\)\\.textContent/);
  assert.match(app, /\\$\\('welcome-copy'\\)\\.textContent/);
});
