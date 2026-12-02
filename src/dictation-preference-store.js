'use strict';

const path = require('node:path');
const fsDefault = require('node:fs/promises');
const { randomUUID } = require('node:crypto');
const { normalizeLanguageTag } = require('./dictation-language-setup');

function createDictationPreferenceStore({ appDataPath, fs = fsDefault } = {}) {
  if (typeof appDataPath !== 'string' || !path.isAbsolute(appDataPath)) {
    throw new TypeError('A valid absolute operating-system app-data path is required.');
  }

  const directory = path.join(appDataPath, 'Brightdesk', 'Voice');
  const filePath = path.join(directory, 'dictation-preferences.json');
  const sharedRoot = path.join(appDataPath, 'Brightdesk');

  async function ensurePrivateDirectories() {
    for (const target of [sharedRoot, directory]) {
      try {
        await fs.mkdir(target, { mode: 0o700 });
      } catch (error) {
        if (error.code !== 'EEXIST') throw error;
      }
      const info = await fs.lstat(target);
      if (!info.isDirectory() || info.isSymbolicLink()) {
        throw new Error('The shared Brightdesk dictation preference directory is not a regular directory.');
      }
      if (process.platform !== 'win32') await fs.chmod(target, 0o700);
    }
  }

  async function read() {
    await ensurePrivateDirectories();
    let info;
    try {
      info = await fs.lstat(filePath);
    } catch (error) {
      if (error.code === 'ENOENT') return null;
      throw error;
    }

    if (!info.isFile() || info.isSymbolicLink()) {
      throw new Error('The shared Brightdesk dictation preference file is not a regular file.');
    }

    const parsed = JSON.parse(await fs.readFile(filePath, 'utf8'));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('The shared Brightdesk dictation preference file is invalid.');
    }
    const keys = Object.keys(parsed).sort();
    if (parsed.schemaVersion !== 1 ||
        typeof parsed.language !== 'string' ||
        !normalizeLanguageTag(parsed.language) ||
        keys.join(',') !== 'language,schemaVersion') {
      throw new Error('The shared Brightdesk dictation preference has an unsupported format.');
    }
    return { schemaVersion: 1, language: normalizeLanguageTag(parsed.language) };
  }

  async function writeDefault(language) {
    const normalized = normalizeLanguageTag(language);
    if (!normalized) throw new TypeError('A valid BCP 47 dictation language tag is required.');

    await ensurePrivateDirectories();

    const temporaryPath = path.join(directory, '.dictation-default-' + randomUUID() + '.tmp');
    const contents = JSON.stringify({ schemaVersion: 1, language: normalized }, null, 2) + '\n';
    try {
      // Publish a fully written file with an atomic no-replace hard link. A
      // competing product can never observe a partially written JSON file.
      await fs.writeFile(temporaryPath, contents, { encoding: 'utf8', flag: 'wx', mode: 0o600 });
      try {
        await fs.link(temporaryPath, filePath);
        return { schemaVersion: 1, language: normalized, created: true };
      } catch (error) {
        if (error.code !== 'EEXIST') throw error;
        const existing = await read();
        if (!existing) throw new Error('The shared dictation preference could not be read after initialisation.');
        return { ...existing, created: false };
      }
    } finally {
      await fs.unlink(temporaryPath).catch(() => {});
    }
  }

  async function write(language) {
    const normalized = normalizeLanguageTag(language);
    if (!normalized) throw new TypeError('A valid BCP 47 dictation language tag is required.');

    await ensurePrivateDirectories();

    try {
      const info = await fs.lstat(filePath);
      if (!info.isFile() || info.isSymbolicLink()) {
        throw new Error('The shared Brightdesk dictation preference path is not a regular file.');
      }
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }

    const temporaryPath = path.join(directory, '.dictation-preferences-' + randomUUID() + '.tmp');
    const contents = JSON.stringify({ schemaVersion: 1, language: normalized }, null, 2) + '\n';
    try {
      await fs.writeFile(temporaryPath, contents, { encoding: 'utf8', flag: 'wx', mode: 0o600 });
      await fs.rename(temporaryPath, filePath);
    } catch (error) {
      await fs.unlink(temporaryPath).catch(() => {});
      throw error;
    }

    return { schemaVersion: 1, language: normalized };
  }

  return Object.freeze({ filePath, read, write, writeDefault });
}

module.exports = { createDictationPreferenceStore };
