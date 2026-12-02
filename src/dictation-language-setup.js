'use strict';

(function exposeDictationLanguageSetup(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.BrightdeskDictationLanguageSetup = api;
})(typeof globalThis === 'object' ? globalThis : this, () => {
  const VALID_SOURCE = new Set(['electron-native', 'process-environment', 'unavailable']);
  const LANGUAGE_TAG = /^[A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8})*$/;

  function normalizeLanguageTag(value) {
    if (typeof value !== 'string') return null;
    const tag = value.trim();
    if (!tag || tag.length > 255 || !LANGUAGE_TAG.test(tag)) return null;
    return tag;
  }

  function normalizeSystemLanguageResult(result) {
    const source = VALID_SOURCE.has(result?.source) ? result.source : 'unavailable';
    const preferences = [];
    const seen = new Set();
    const values = Array.isArray(result?.preferences) ? result.preferences : [];

    for (const value of values) {
      const tag = normalizeLanguageTag(value);
      if (!tag) continue;
      const key = tag.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      preferences.push(tag);
    }

    return {
      source: preferences.length ? source : 'unavailable',
      preferences
    };
  }

  function resolveInitialDictationLanguage(savedPreference, preferences) {
    const saved = normalizeLanguageTag(savedPreference);
    if (saved) return { value: saved, source: 'saved-preference' };

    const normalized = normalizeSystemLanguageResult({
      source: 'electron-native',
      preferences
    });
    if (normalized.preferences.length) {
      return { value: normalized.preferences[0], source: 'system-suggestion' };
    }
    return { value: '', source: 'unavailable' };
  }

  return {
    normalizeLanguageTag,
    normalizeSystemLanguageResult,
    resolveInitialDictationLanguage
  };
});
