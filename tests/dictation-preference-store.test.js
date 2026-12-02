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


test('initialises the system-language default only when no preference exists', async () => {
  await withStore(async ({ store }) => {
    const result = await store.writeDefault('en-AU');
    assert.deepEqual(result, { schemaVersion: 1, language: 'en-AU', created: true });
    assert.deepEqual(await store.read(), { schemaVersion: 1, language: 'en-AU' });
  });
});

test('never overwrites an existing manually selected language with a system default', async () => {
  await withStore(async ({ store }) => {
    await store.write('fr-CA');
    const result = await store.writeDefault('en-AU');
    assert.deepEqual(result, { schemaVersion: 1, language: 'fr-CA', created: false });
    assert.deepEqual(await store.read(), { schemaVersion: 1, language: 'fr-CA' });
  });
});

test('two product processes racing to initialise a preference keep the first atomic value', async () => {
  await withStore(async ({ root, store }) => {
    const otherProductStore = createDictationPreferenceStore({ appDataPath: root });
    const results = await Promise.all([
      store.writeDefault('en-AU'),
      otherProductStore.writeDefault('de-DE')
    ]);
    const saved = await store.read();
    assert.ok(['en-AU', 'de-DE'].includes(saved.language));
    assert.equal(results.filter(result => result.created).length, 1);
    assert.equal(results.every(result => result.language === saved.language), true);
  });
});


test('keeps the shared preference directory private on POSIX systems', async () => {
  if (process.platform === 'win32') return;
  await withStore(async ({ store }) => {
    await store.write('en-AU');
    const directory = path.dirname(store.filePath);
    const rootMode = (await fs.stat(path.dirname(directory))).mode & 0o777;
    const voiceMode = (await fs.stat(directory)).mode & 0o777;
    const fileMode = (await fs.stat(store.filePath)).mode & 0o777;
    assert.equal(rootMode, 0o700);
    assert.equal(voiceMode, 0o700);
    assert.equal(fileMode, 0o600);
  });
});

test('rejects a symlinked shared Brightdesk directory on POSIX systems', async () => {
  if (process.platform === 'win32') return;
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'brightdesk-dictation-symlink-'));
  try {
    const external = path.join(root, 'external');
    await fs.mkdir(external);
    await fs.symlink(external, path.join(root, 'Brightdesk'));
    const store = createDictationPreferenceStore({ appDataPath: root });
    await assert.rejects(store.read(), /not a regular directory/);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});
