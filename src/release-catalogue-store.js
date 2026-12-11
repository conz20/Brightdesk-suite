'use strict';

const fs = require('node:fs/promises');
const fsNative = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { evaluateSignedReleasePolicy } = require('./release-catalogue-policy');
const { compareStableReleaseVersions } = require('./release-manifest-trust');

const STATE_SCHEMA_VERSION = 1;
const MAX_STATE_BYTES = 4096;

function invalidState(message, cause) {
  const error = new Error(message);
  error.name = 'ReleaseCatalogueStateError';
  error.code = 'RELEASE_CATALOGUE_STATE_INVALID';
  if (cause) error.cause = cause;
  return error;
}

function isStableVersion(value) {
  return typeof value === 'string' && compareStableReleaseVersions(value, value) === 0;
}

function validateState(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw invalidState('The saved Brightdesk release state is not a valid object.');
  }
  const keys = Object.keys(value);
  if (keys.length !== 2
    || !Object.hasOwn(value, 'schemaVersion')
    || !Object.hasOwn(value, 'highestAcceptedVersion')
    || value.schemaVersion !== STATE_SCHEMA_VERSION
    || !isStableVersion(value.highestAcceptedVersion)) {
    throw invalidState('The saved Brightdesk release state is invalid. Brightdesk will not reset or ignore its anti-replay record.');
  }
  return value.highestAcceptedVersion;
}

async function readRegularFileWithoutFollowingLinks(filePath) {
  let before;
  try {
    before = await fs.lstat(filePath);
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }

  if (before.isSymbolicLink() || !before.isFile()) {
    throw invalidState('The saved Brightdesk release state must be a regular file, not a symbolic link or special file.');
  }
  if (before.size <= 0 || before.size > MAX_STATE_BYTES) {
    throw invalidState('The saved Brightdesk release state is empty or exceeds its size limit.');
  }

  let handle;
  try {
    const flags = fsNative.constants.O_RDONLY | (fsNative.constants.O_NOFOLLOW || 0);
    handle = await fs.open(filePath, flags);
    const opened = await handle.stat();
    if (!opened.isFile()
      || opened.dev !== before.dev
      || opened.ino !== before.ino
      || opened.size !== before.size
      || opened.mtimeMs !== before.mtimeMs
      || opened.ctimeMs !== before.ctimeMs) {
      throw invalidState('The saved Brightdesk release state changed while it was being opened.');
    }

    const bytes = await handle.readFile();
    const after = await handle.stat();
    if (bytes.length !== before.size
      || after.dev !== opened.dev
      || after.ino !== opened.ino
      || after.size !== opened.size
      || after.mtimeMs !== opened.mtimeMs
      || after.ctimeMs !== opened.ctimeMs) {
      throw invalidState('The saved Brightdesk release state changed while it was being read.');
    }
    return bytes;
  } catch (error) {
    if (error.code === 'ELOOP' || error.code === 'EMLINK') {
      throw invalidState('The saved Brightdesk release state must not be a symbolic link.', error);
    }
    if (error.code === 'RELEASE_CATALOGUE_STATE_INVALID') throw error;
    throw invalidState('Could not safely read the saved Brightdesk release state.', error);
  } finally {
    if (handle) {
      try { await handle.close(); } catch {}
    }
  }
}

async function writeAtomic(filePath, version) {
  const directory = path.dirname(filePath);
  await fs.mkdir(directory, { recursive: true, mode: 0o700 });
  const temporaryPath = filePath + '.' + process.pid + '.' + randomUUID() + '.tmp';
  const payload = Buffer.from(JSON.stringify({
    schemaVersion: STATE_SCHEMA_VERSION,
    highestAcceptedVersion: version
  }) + '\n', 'utf8');

  let handle;
  let created = false;
  let writeError = null;
  try {
    const flags = fsNative.constants.O_WRONLY
      | fsNative.constants.O_CREAT
      | fsNative.constants.O_EXCL
      | (fsNative.constants.O_NOFOLLOW || 0);
    handle = await fs.open(temporaryPath, flags, 0o600);
    created = true;
    await handle.writeFile(payload);
    await handle.sync();
  } catch (error) {
    writeError = error;
  } finally {
    if (handle) {
      try { await handle.close(); } catch (error) { if (!writeError) writeError = error; }
    }
  }

  if (writeError) {
    if (created) {
      try { await fs.unlink(temporaryPath); } catch {}
    }
    throw writeError;
  }

  try {
    await fs.rename(temporaryPath, filePath);
    await fs.chmod(filePath, 0o600).catch(() => {});
    // Best-effort directory sync makes the rename durable on filesystems that support it.
    let directoryHandle;
    try {
      directoryHandle = await fs.open(directory, 'r');
      await directoryHandle.sync();
    } catch {
      // Some supported platforms do not allow opening or syncing a directory.
    } finally {
      if (directoryHandle) {
        try { await directoryHandle.close(); } catch {}
      }
    }
  } catch (error) {
    try { await fs.unlink(temporaryPath); } catch {}
    throw error;
  }
}

function createReleaseCatalogueStore({ filePath } = {}) {
  if (typeof filePath !== 'string' || !path.isAbsolute(filePath)) {
    throw new TypeError('An absolute release catalogue state file path is required.');
  }

  let acceptQueue = Promise.resolve();

  async function readHighestAcceptedVersion() {
    const bytes = await readRegularFileWithoutFollowingLinks(filePath);
    if (bytes === null) return null;
    let parsed;
    try {
      const decoder = new TextDecoder('utf-8', { fatal: true });
      parsed = JSON.parse(decoder.decode(bytes));
    } catch (error) {
      throw invalidState('The saved Brightdesk release state is not valid UTF-8 JSON.', error);
    }
    return validateState(parsed);
  }

  function acceptVerifiedRelease({ verification, installedVersion = null } = {}) {
    const operation = acceptQueue.then(async () => {
      const highestAcceptedVersion = await readHighestAcceptedVersion();
      const policy = evaluateSignedReleasePolicy({
        verification,
        installedVersion,
        highestAcceptedVersion
      });
      if (!policy.accepted) return Object.freeze({ ...policy, persisted: false });

      const nextVersion = policy.nextHighestAcceptedVersion;
      const shouldAdvance = highestAcceptedVersion === null
        || compareStableReleaseVersions(nextVersion, highestAcceptedVersion) === 1;
      if (shouldAdvance) await writeAtomic(filePath, nextVersion);

      return Object.freeze({
        ...policy,
        persisted: true
      });
    });

    // Keep the queue usable after a rejected write while returning the original error.
    acceptQueue = operation.catch(() => {});
    return operation;
  }

  return Object.freeze({
    readHighestAcceptedVersion,
    acceptVerifiedRelease
  });
}

module.exports = {
  createReleaseCatalogueStore,
  STATE_SCHEMA_VERSION,
  MAX_STATE_BYTES
};
