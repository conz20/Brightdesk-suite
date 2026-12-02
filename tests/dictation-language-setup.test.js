'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  normalizeLanguageTag,
  normalizeSystemLanguageResult,
  resolveInitialDictationLanguage
} = require('../src/dictation-language-setup');

test('accepts ordinary BCP 47 language, script and region tags', () => {
  assert.equal(normalizeLanguageTag('en-AU'), 'en-AU');
  assert.equal(normalizeLanguageTag('zh-Hant-TW'), 'zh-Hant-TW');
  assert.equal(normalizeLanguageTag('ar'), 'ar');
});

test('rejects invalid locale strings rather than guessing', () => {
  assert.equal(normalizeLanguageTag('C.UTF-8'), null);
  assert.equal(normalizeLanguageTag('not a language'), null);
  assert.equal(normalizeLanguageTag('../en-AU'), null);
  assert.equal(normalizeLanguageTag(''), null);
  assert.equal(normalizeLanguageTag(null), null);
});

test('preserves the operating-system preference order and removes duplicates', () => {
  assert.deepEqual(
    normalizeSystemLanguageResult({
      source: 'electron-native',
      preferences: ['en-AU', 'fr-CA', 'en-AU', 'de-DE']
    }),
    { source: 'electron-native', preferences: ['en-AU', 'fr-CA', 'de-DE'] }
  );
});

test('does not return a source when no valid language preference exists', () => {
  assert.deepEqual(
    normalizeSystemLanguageResult({
      source: 'electron-native',
      preferences: ['C', 'und', '../bad']
    }),
    { source: 'unavailable', preferences: [] }
  );
});

test('rejects unknown result sources and does not assume English', () => {
  assert.deepEqual(
    normalizeSystemLanguageResult({ source: 'remote-service', preferences: [] }),
    { source: 'unavailable', preferences: [] }
  );
});

test('keeps a manually saved language instead of replacing it with a new system suggestion', () => {
  assert.deepEqual(
    resolveInitialDictationLanguage('fr-CA', ['en-AU', 'de-DE']),
    { value: 'fr-CA', source: 'saved-preference' }
  );
});

test('preselects the first system preference when no saved choice exists', () => {
  assert.deepEqual(
    resolveInitialDictationLanguage('', ['en-AU', 'fr-CA']),
    { value: 'en-AU', source: 'system-suggestion' }
  );
});

test('returns no language when neither a saved choice nor system preference is valid', () => {
  assert.deepEqual(
    resolveInitialDictationLanguage('../bad', ['C', 'und']),
    { value: '', source: 'unavailable' }
  );
});

test('preserves specific language tags without collapsing them into macrolanguages', () => {
  assert.deepEqual(
    resolveInitialDictationLanguage('', ['cmn-Hans', 'zh-Hant']),
    { value: 'cmn-Hans', source: 'system-suggestion' }
  );
});
