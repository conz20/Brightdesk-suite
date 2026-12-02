'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');
const html = read('src/index.html');
const app = read('src/app.js');
const languageService = read('src/language-service.js');
const helper = read('src/dictation-language-setup.js');

const requiredKeys = [
  'dictation.title',
  'dictation.description',
  'dictation.detecting',
  'dictation.detected',
  'dictation.noneDetected',
  'dictation.choose',
  'dictation.select',
  'dictation.noPacks',
  'dictation.systemHelp',
  'dictation.save',
  'dictation.saved',
  'dictation.saveError',
  'dictation.savedPreference'
];

test('dictation language controls are separate from display and proofing language settings', () => {
  assert.match(html, /id="dictation-language-centre"/);
  assert.match(html, /id="dictation-language-choice"/);
  assert.match(html, /id="dictation-system-language-status"/);
  assert.match(html, /id="save-dictation-language"/);
  assert.match(html, /id="dictation-pack-status"/);
  assert.match(html, /id="display-language"/);
  assert.match(html, /id="proofing-language"/);
  assert.ok(html.indexOf('dictation-language-centre') < html.indexOf('dictionary-centre-title'));
});

test('the language helper loads before the application script', () => {
  assert.ok(html.indexOf('dictation-language-setup.js') > html.indexOf('app-setup-policy.js'));
  assert.ok(html.indexOf('dictation-language-setup.js') < html.indexOf('app.js'));
  assert.match(helper, /BrightdeskDictationLanguageSetup/);
});

test('the Language Centre requests OS preferences and saves only an explicit language choice', () => {
  assert.match(app, /getSystemLanguagePreferences\?\.\(\)/);
  assert.match(app, /getDictationLanguagePreference\?\.\(\)/);
  assert.match(app, /initialiseDictationLanguagePreference\?\.\(normalized\.preferences\[0\]\)/);
  assert.match(app, /refreshDictationLanguagePreferences\(\{ initialiseDefault: true \}\)/);
  assert.match(app, /setDictationLanguagePreference\?\.\(value\)/);
  assert.doesNotMatch(app, /localStorage\.setItem\('brightdesk-dictation-language-v1'/);
  assert.match(app, /addEventListener\('click', saveDictationLanguagePreference\)/);
  assert.match(app, /select\.value = state\.dictationLanguageSelection/);
});

test('first-run language detection is a suggestion and does not claim a dictation model is installed', () => {
  assert.match(html, /dictation\.systemHelp/);
  assert.match(html, /dictation\.noPacks/);
  assert.match(app, /packStatus\.textContent = t\('dictation\.noPacks'\)/);
  assert.doesNotMatch(app, /installDictationModel|downloadDictationModel/);
});

test('all bundled Brightdesk interface language packs contain the new labels', () => {
  const packs = ['en-AU', 'fr-FR', 'de-DE', 'es-ES'];
  for (const code of packs) {
    const pack = JSON.parse(read('src/languages/' + code + '.json'));
    for (const key of requiredKeys) {
      assert.equal(typeof pack.translations[key], 'string', code + ' is missing ' + key);
      assert.ok(pack.translations[key].trim().length > 0, code + ' has an empty value for ' + key);
    }
  }
});

test('the built-in language catalogue requires every dictation label in each language pack', () => {
  for (const key of requiredKeys) {
    assert.ok(languageService.includes("'" + key + "'"));
  }
});

test('the saved dictation preference uses the protected shared store and no audio or transcript is sent', () => {
  const start = app.indexOf('function saveDictationLanguagePreference()');
  const end = app.indexOf('\nfunction ', start + 10);
  const saveFunction = app.slice(start, end === -1 ? undefined : end);
  assert.match(saveFunction, /setDictationLanguagePreference\?\.\(value\)/);
  assert.doesNotMatch(saveFunction, /localStorage\./);
  assert.doesNotMatch(saveFunction, /fetch\(|XMLHttpRequest|https?:\/\/|microphone|audio|transcript/i);
});
