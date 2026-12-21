'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { verifyProductSource } = require('../scripts/verify-product-sources');

const REQUIRED = ['app.js', 'main.js', 'preload.js', 'file-service.js', 'style.css'];

function makeProduct(t, folder, html, extraFiles = []) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bd-product-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const src = path.join(root, folder, 'src');
  fs.mkdirSync(src, { recursive: true });
  for (const file of REQUIRED) fs.writeFileSync(path.join(src, file), '');
  fs.writeFileSync(path.join(src, 'index.html'), html);
  for (const file of extraFiles) {
    fs.mkdirSync(path.dirname(path.join(root, folder, file)), { recursive: true });
    fs.writeFileSync(path.join(root, folder, file), '');
  }
  return root;
}

const notesHtml = '<script src="../vendor-notecraft/notes-shapes.js"></script>';

test('Brightdesk Notes may load scripts from its packed vendor-notecraft folder', t => {
  const root = makeProduct(t, '04-Brightdesk-Notes', notesHtml, ['vendor-notecraft/notes-shapes.js']);
  const result = verifyProductSource('notes', '04-Brightdesk-Notes', root);
  assert.deepEqual(result.missing, []);
  assert.equal(result.ok, true);
});

test('a missing file in vendor-notecraft is still reported', t => {
  const root = makeProduct(t, '04-Brightdesk-Notes', notesHtml);
  const result = verifyProductSource('notes', '04-Brightdesk-Notes', root);
  assert.deepEqual(result.missing, ['missing renderer asset: ../vendor-notecraft/notes-shapes.js']);
});

test('other products may not load files from outside their src folder', t => {
  const root = makeProduct(t, '05-Brightdesk-Database', notesHtml, ['vendor-notecraft/notes-shapes.js']);
  const result = verifyProductSource('database', '05-Brightdesk-Database', root);
  assert.deepEqual(result.missing, ['unsafe renderer asset reference: ../vendor-notecraft/notes-shapes.js']);
});

test('Notes may not reach past its own folder or into other folders beside src', t => {
  const html = '<script src="../../outside.js"></script><script src="../vendor-notecraft-other/x.js"></script><script src="../vendor-notecraft/../secret.js"></script>';
  const root = makeProduct(t, '04-Brightdesk-Notes', html, ['vendor-notecraft-other/x.js', 'secret.js']);
  fs.writeFileSync(path.join(root, 'outside.js'), '');
  const result = verifyProductSource('notes', '04-Brightdesk-Notes', root);
  assert.equal(result.missing.length, 3);
  for (const entry of result.missing) assert.match(entry, /^unsafe renderer asset reference: /);
});

test('the Notes installer packs vendor-notecraft and no other product installer does', () => {
  const configPath = path.join(__dirname, '..', 'electron-builder.app.config.js');
  const original = process.env.BRIGHTDESK_APP_ID;
  try {
    for (const id of ['pages', 'sheets', 'slides', 'notes', 'database', 'forms', 'lists', 'planner', 'todo', 'loop']) {
      process.env.BRIGHTDESK_APP_ID = id;
      delete require.cache[configPath];
      const { files } = require(configPath);
      assert.equal(files.includes('04-Brightdesk-Notes/vendor-notecraft/**/*'), id === 'notes', id);
    }
  } finally {
    if (original === undefined) delete process.env.BRIGHTDESK_APP_ID;
    else process.env.BRIGHTDESK_APP_ID = original;
    delete require.cache[configPath];
  }
});
