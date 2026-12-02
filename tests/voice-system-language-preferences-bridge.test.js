'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const helperPath = path.join(root, 'src/vendor/brightdesk-common-libs/system-language-preferences.mjs');
const provenancePath = path.join(root, 'src/vendor/brightdesk-common-libs/UPSTREAM.json');
const helperSource = fs.readFileSync(helperPath);
const mainSource = fs.readFileSync(path.join(root, 'src/main.js'), 'utf8');
const preloadSource = fs.readFileSync(path.join(root, 'src/preload.js'), 'utf8');

function gitBlobSha(contents) {
  const header = Buffer.from('blob ' + contents.length + '\0');
  return crypto.createHash('sha1').update(Buffer.concat([header, contents])).digest('hex');
}

test('vendors the exact pinned Common-Libs system-language helper', () => {
  const provenance = JSON.parse(fs.readFileSync(provenancePath, 'utf8'));
  assert.equal(provenance.repository, 'conz20/Brightdesk-Common-Libs');
  assert.equal(provenance.commit, 'c5ae340486fc0bb200a14dc5b8548e905ae1203d');
  assert.equal(provenance.sourcePath, 'src/system-language-preferences.mjs');
  assert.equal(provenance.apiVersion, '0.1');
  assert.equal(provenance.gitBlobSha, '74b54cf3f5395eb78b8537b022738a42edb30170');
  assert.equal(gitBlobSha(helperSource), provenance.gitBlobSha);
});

test('main process exposes language preferences only to authorised product windows', () => {
  const handlerIndex = mainSource.indexOf("ipcMain.handle('voice:system-language-preferences'");
  assert.notEqual(handlerIndex, -1);
  const handler = mainSource.slice(handlerIndex, mainSource.indexOf('\n});', handlerIndex) + 4);
  assert.match(handler, /senderIsMain\(event\)/);
  assert.match(handler, /detectPreferredSystemLanguages\s*\(\{\s*app\s*\}\)/);
  assert.match(handler, /await import\('\.\/vendor\/brightdesk-common-libs\/system-language-preferences\.mjs'\)/);
});

test('preload exposes a read-only request for system language preferences', () => {
  assert.match(
    preloadSource,
    /getSystemLanguagePreferences:\s*\(\)\s*=>\s*ipcRenderer\.invoke\('voice:system-language-preferences'\)/,
  );
});

test('the bridge does not persist, upload or log system language preferences', () => {
  const handlerIndex = mainSource.indexOf("ipcMain.handle('voice:system-language-preferences'");
  const handler = mainSource.slice(handlerIndex, mainSource.indexOf('\n});', handlerIndex) + 4);
  assert.doesNotMatch(handler, /writeFile|fetch\(|https?:\/\/|console\./i);
});
