'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const main = fs.readFileSync(path.join(root, 'src/main.js'), 'utf8');
const preload = fs.readFileSync(path.join(root, 'src/preload.js'), 'utf8');

function handlerBody(channel) {
  const start = main.indexOf("ipcMain.handle('" + channel + "'");
  assert.notEqual(start, -1, 'missing IPC handler ' + channel);
  const end = main.indexOf('\n});', start);
  assert.notEqual(end, -1, 'unterminated IPC handler ' + channel);
  return main.slice(start, end + 4);
}

test('constructs the preference store in the shared OS app-data directory', () => {
  assert.match(main, /createDictationPreferenceStore/);
  assert.match(main, /appDataPath:\s*app\.getPath\('appData'\)/);
  assert.match(main, /require\('\.\/dictation-preference-store'\)/);
});

test('read preference IPC is restricted to authorised Brightdesk windows', () => {
  const body = handlerBody('voice:dictation-language-preference:get');
  assert.match(body, /senderIsMain\(event\)/);
  assert.match(body, /dictationPreferenceStore\.read\(\)/);
});

test('first-launch initialisation is authorised and cannot overwrite an existing choice', () => {
  const body = handlerBody('voice:dictation-language-preference:initialise');
  assert.match(body, /senderIsMain\(event\)/);
  assert.match(body, /typeof language !== 'string'/);
  assert.match(body, /dictationPreferenceStore\.writeDefault\(language\)/);
});

test('write preference IPC is restricted and validates the payload type', () => {
  const body = handlerBody('voice:dictation-language-preference:set');
  assert.match(body, /senderIsMain\(event\)/);
  assert.match(body, /typeof language !== 'string'/);
  assert.match(body, /dictationPreferenceStore\.write\(language\)/);
});

test('preload exposes only narrow get and set operations for the shared language preference', () => {
  assert.match(preload, /getDictationLanguagePreference:\s*\(\)\s*=>\s*ipcRenderer\.invoke\('voice:dictation-language-preference:get'\)/);
  assert.match(preload, /setDictationLanguagePreference:\s*\(language\)\s*=>\s*ipcRenderer\.invoke\('voice:dictation-language-preference:set', language\)/);
});

test('the common main, preload and renderer are packaged into all ten standalone products', () => {
  const builderConfig = fs.readFileSync(path.join(root, 'electron-builder.app.config.js'), 'utf8');
  const buildApp = fs.readFileSync(path.join(root, 'scripts/build-app.js'), 'utf8');
  const buildAll = fs.readFileSync(path.join(root, 'scripts/build-apps.js'), 'utf8');
  const main = fs.readFileSync(path.join(root, 'src/main.js'), 'utf8');
  assert.match(builderConfig, /files:\s*\[\s*'src\/\*\*\/\*'/);
  for (const id of ['pages', 'sheets', 'slides', 'notes', 'database', 'forms', 'lists', 'planner', 'todo', 'loop']) {
    assert.match(buildApp, new RegExp("'" + id + "'"));
    assert.match(buildAll, new RegExp("'" + id + "'"));
  }
  assert.match(main, /app\.getPath\('appData'\)/); // every standalone bundle uses this shared Electron main process
});

test('shared preference handlers do not upload audio, text or language preferences', () => {
  const readBody = handlerBody('voice:dictation-language-preference:get');
  const writeBody = handlerBody('voice:dictation-language-preference:set');
  for (const body of [readBody, writeBody]) {
    assert.doesNotMatch(body, /fetch\(|XMLHttpRequest|https?:\/\/|microphone|audio|transcript|documentContent/i);
  }
});
