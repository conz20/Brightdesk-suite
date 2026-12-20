'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const vendorPath = path.join(root, 'src', 'vendor', 'brightdesk-common-libs', 'json-storage.js');
const metadataPath = path.join(root, 'src', 'vendor', 'brightdesk-common-libs', 'UPSTREAM.json');
const common = require(vendorPath);

test('Suite loads the pinned Common-Libs storage helper before its renderer', () => {
  const html = fs.readFileSync(path.join(root, 'src', 'index.html'), 'utf8');
  const vendorScript = html.indexOf('vendor/brightdesk-common-libs/json-storage.js');
  const appScript = html.indexOf('app.js');
  assert.ok(vendorScript >= 0, 'local vendor script is present');
  assert.ok(appScript > vendorScript, 'vendor helper loads before app.js');
});

test('Suite uses Common-Libs JSON helpers for document and setup storage', () => {
  const app = fs.readFileSync(path.join(root, 'src', 'app.js'), 'utf8');
  assert.match(app, /const commonJsonStorage = window\.BrightdeskCommonLibs/);
  assert.match(app, /commonJsonStorage\.cloneJsonValue\(value\)/);
  assert.match(app, /commonJsonStorage\.writeJsonValue\(localStorage, 'brightdesk-docs-v3'/);
  assert.match(app, /commonJsonStorage\.readJsonValue\(localStorage, 'brightdesk-docs-v3', \{ fallbackKeys: \['brightdesk-docs-v2'\]/);
  assert.match(app, /commonJsonStorage\.writeJsonValue\(localStorage, 'brightdesk-app-setup-v1'/);
  assert.match(app, /brightdesk-doc-\$\{id\}-v1/);
});

test('vendored helper exactly matches its declared Brightdesk Common-Libs Git blob', () => {
  const source = fs.readFileSync(vendorPath);
  const metadata = JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
  const gitBlob = crypto.createHash('sha1')
    .update(Buffer.concat([Buffer.from('blob ' + source.length + '\0'), source]))
    .digest('hex');

  assert.equal(metadata.repository, 'conz20/Brightdesk-Common-Libs');
  assert.equal(metadata.commit, '5adecbc4d1e4236a1587bd295addeb706f1aab86');
  assert.equal(metadata.sourcePath, 'src/browser/json-storage.js');
  assert.equal(metadata.apiVersion, '0.1');
  assert.equal(metadata.gitBlobSha, 'c32eed522d283bcf24aeda25729c79f655b37497');
  assert.equal(gitBlob, metadata.gitBlobSha);
});

test('readJsonValue prefers current data and falls back to the legacy v2 key', () => {
  const values = new Map([
    ['brightdesk-docs-v2', JSON.stringify({ pages: { title: 'Legacy page' } })]
  ]);
  const storage = {
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, value)
  };

  const migrated = common.readJsonValue(storage, 'brightdesk-docs-v3', {
    fallbackKeys: ['brightdesk-docs-v2'],
    fallbackValue: null
  });
  assert.deepEqual(migrated, { pages: { title: 'Legacy page' } });

  values.set('brightdesk-docs-v3', JSON.stringify({ pages: { title: 'Current page' } }));
  assert.deepEqual(common.readJsonValue(storage, 'brightdesk-docs-v3', {
    fallbackKeys: ['brightdesk-docs-v2'],
    fallbackValue: null
  }), { pages: { title: 'Current page' } });
});

test('writeJsonValue rejects non-JSON values and does not overwrite existing storage', () => {
  const values = new Map([['brightdesk-docs-v3', '{"safe":true}']]);
  const storage = {
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, value)
  };

  assert.throws(() => common.writeJsonValue(storage, 'brightdesk-docs-v3', undefined), /cannot serialize to undefined/i);
  assert.equal(values.get('brightdesk-docs-v3'), '{"safe":true}');
  common.writeJsonValue(storage, 'brightdesk-docs-v3', { safe: false });
  assert.equal(values.get('brightdesk-docs-v3'), '{"safe":false}');
});
