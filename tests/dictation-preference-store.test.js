'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { createDictationPreferenceStore } = require('../src/dictation-preference-store');

async function withStore(run) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'brightdesk-dictation-preference-'));
  try {
    const store = createDictationPreferenceStore({ appDataPath: root });
    await run({ root, store });
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
}

test('uses one Brightdesk Voice preference location under the shared OS app-data directory', () => {
  const store = createDictationPreferenceStore({ appDataPath: path.resolve('/tmp/brightdesk-test') });
  assert.equal(
    store.filePath,
    path.join(path.resolve('/tmp/brightdesk-test'), 'Brightdesk', 'Voice', 'dictation-preferences.json')
  );
});

test('returns null when the shared preference has not been saved', async () => {
  await withStore(async ({ store }) => {
    assert.equal(await store.read(), null);
  });
});

test('writes and reads the preferred BCP 47 language tag', async () => {
  await withStore(async ({ store }) => {
    assert.deepEqual(await store.write('en-AU'), { schemaVersion: 1, language: 'en-AU' });
    assert.deepEqual(await store.read(), { schemaVersion: 1, language: 'en-AU' });
  });
});

test('allows later product installs to read the same shared preference', async () => {
  await withStore(async ({ root, store }) => {
    await store.write('fr-CA');
    const anotherProductStore = createDictationPreferenceStore({ appDataPath: root });
    assert.deepEqual(await anotherProductStore.read(), { schemaVersion: 1, language: 'fr-CA' });
  });
});

test('updates the selected language atomically without adding unrelated fields', async () => {
  await withStore(async ({ store }) => {
    await store.write('en-AU');
    await store.write('zh-Hant-TW');
    assert.deepEqual(await store.read(), { schemaVersion: 1, language: 'zh-Hant-TW' });
  });
});

test('rejects invalid language tags without creating a preference file', async () => {
  await withStore(async ({ store }) => {
    await assert.rejects(store.write('../en-AU'), /valid BCP 47/);
    assert.equal(await store.read(), null);
  });
});

test('rejects non-absolute app-data paths', () => {
  assert.throws(() => createDictationPreferenceStore({ appDataPath: 'relative/path' }), /absolute/);
});

test('does not accept malformed JSON or unsupported preference schemas', async () => {
  await withStore(async ({ store }) => {
    await fs.mkdir(path.dirname(store.filePath), { recursive: true });
    await fs.writeFile(store.filePath, '{bad json', 'utf8');
    await assert.rejects(store.read());
    await fs.writeFile(store.filePath, JSON.stringify({ schemaVersion: 2, language: 'en-AU' }), 'utf8');
    await assert.rejects(store.read(), /unsupported format/);
  });
});
