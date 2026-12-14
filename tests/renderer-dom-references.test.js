'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

test('every static renderer element reference has a matching HTML element', () => {
  const html = read('src/index.html');
  const app = read('src/app.js');
  const htmlIds = new Set([...html.matchAll(new RegExp(String.raw\`\\bid="([^"]+)"\`, 'g'))].map(match => match[1]));
  const referencedIds = [...app.matchAll(new RegExp(String.raw\`\\$\\('([^']+)'\\)\`, 'g'))].map(match => match[1]);
  const optionalElements = new Set(['formula-input']);
  const missing = [...new Set(referencedIds.filter(id => !htmlIds.has(id) && !optionalElements.has(id)))].sort();

  assert.deepEqual(missing, [], 'renderer selectors must not target missing HTML elements');
  assert.ok(app.includes("const formula = $('formula-input');"));
  assert.ok(app.includes("if (formula && document.activeElement !== formula)"));
});

test('the export action is wired and its supported document UI elements exist', () => {
  const html = read('src/index.html');
  const app = read('src/app.js');
  for (const id of ['export-button', 'todo-task-count', 'proofing-status', 'welcome-copy']) {
    assert.ok(html.includes(\`id="\${id}"\`), \`missing HTML element: \${id}\`);
  }
  assert.ok(app.includes("$('export-button').addEventListener('click',exportCurrent)"));
  assert.ok(app.includes("$('todo-task-count').textContent"));
  assert.ok(app.includes("$('proofing-status').textContent"));
  assert.ok(app.includes("$('welcome-copy').textContent"));
});
