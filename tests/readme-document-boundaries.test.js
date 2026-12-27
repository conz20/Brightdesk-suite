// README document-boundary regression test
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');

test('Brightdesk Suite README stays focused on branding and the approved product identity', () => {
  assert.match(readme, /Brightdesk identity/);
  assert.match(readme, /Brightdesk Suite experience/);
  assert.match(readme, /Brightdesk Pages/);
  assert.match(readme, /Brightdesk Workspace/);
  assert.doesNotMatch(readme, /^#{1,6}\\s+(?:licen[cs]e|licen[cs]ing|security|vulnerabilit(?:y|ies)|MIT(?:\\s+License)?)\\b/im);
});

test('the operative licence and security policy remain separate root documents', () => {
  const license = fs.readFileSync(path.join(root, 'LICENSE'), 'utf8');
  const security = fs.readFileSync(path.join(root, 'SECURITY.md'), 'utf8');
  assert.match(license, /^MIT License\n/);
  assert.match(security, /^# Brightdesk Security Policy\n/);
  assert.notEqual(license, security);
});

test('the README stays a short introduction and links to the detail', () => {
  const words = readme.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
  assert.ok(words <= 700, `README has ${words} words; put detail in the guides under docs/`);
  for (const guide of ['docs/SUITE-GUIDE.md', 'docs/BRAND-GUIDE.md', 'docs/TECHNICAL-NOTES.md']) {
    assert.ok(readme.includes(`](${guide})`), `README must link to ${guide}`);
  }
});

test('every local link in the README and its guides leads to a real file', () => {
  for (const file of ['README.md', 'docs/SUITE-GUIDE.md', 'docs/BRAND-GUIDE.md', 'docs/TECHNICAL-NOTES.md']) {
    const text = fs.readFileSync(path.join(root, file), 'utf8');
    for (const match of text.matchAll(/\]\(([^)#\s]+)[^)]*\)|src="([^"]+)"/g)) {
      const target = match[1] || match[2];
      if (/^https?:/.test(target)) continue;
      assert.ok(fs.existsSync(path.join(root, path.dirname(file), target)), `${file} links to missing ${target}`);
    }
  }
});

test('the README picture shows all ten apps with their own icons', () => {
  const picture = fs.readFileSync(path.join(root, 'assets/product-experience/brightdesk-ten-apps.svg'), 'utf8');
  for (const name of ['Pages', 'Sheets', 'Decks', 'Notes', 'Database', 'Forms', 'Lists', 'Planner', 'To Do', 'Workspace']) {
    assert.ok(picture.includes(`>${name}</text>`), `picture is missing ${name}`);
  }
  assert.equal((picture.match(/<svg x="/g) || []).length, 10);
  const ids = [...picture.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(ids).size, ids.length, 'ids must be unique');
});
