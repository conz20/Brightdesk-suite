'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');

// Keep this list aligned with Brightdesk's ten customer applications.
// The separate online Help/Wiki is intentionally not a customer application.
const productDocuments = [
  ['Database', 'apps/database/index.html'],
  ['Decks', 'apps/decks/index.html'],
  ['Forms', 'apps/forms/index.html'],
  ['Lists', 'apps/lists/index.html'],
  ['Notes', 'apps/notes/index.html'],
  ['Pages', 'apps/pages/index.html'],
  ['Planner', 'apps/planner/index.html'],
  ['Sheets', 'apps/sheets/index.html'],
  ['To Do', 'apps/todo/index.html'],
  ['Workspace', 'Brightdesk-Workspace/src/index.html']
];

for (const [product, relativePath] of productDocuments) {
  test(product + ' HTML document has its required document metadata', () => {
    const filePath = path.join(root, relativePath);
    assert.ok(fs.existsSync(filePath), product + ' HTML entry point must exist');

    const html = fs.readFileSync(filePath, 'utf8');
    const head = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i);

    assert.match(html, /^\s*<!doctype\s+html\s*>/i, 'must declare an HTML5 doctype');
    assert.match(html, /<html\b[^>]*\blang\s*=\s*["'][^"']+["']/i, 'must declare the document language');
    assert.ok(head, 'must contain a head element');
    assert.match(head[1], /<meta\b[^>]*charset\s*=\s*["']?utf-8["']?/i, 'must declare UTF-8 encoding');
    assert.match(head[1], /<title\b[^>]*>\s*[^<\s][\s\S]*?<\/title>/i, 'must provide a non-empty page title');
  });
}
