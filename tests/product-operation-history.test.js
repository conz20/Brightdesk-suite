'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const {
  MAX_HISTORY_ITEMS,
  readProductOperationHistory,
  writeProductOperationHistory
} = require('../src/product-operation-history');

async function temporaryHistoryPath(t) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'brightdesk-operation-history-'));
  t.after(() => fs.rm(directory, { recursive: true, force: true }));
  return path.join(directory, 'operation-history.json');
}

test('missing local activity history starts empty', async t => {
  const filePath = await temporaryHistoryPath(t);
  assert.deepEqual(readProductOperationHistory(filePath), []);
});

test('writes only bounded local lifecycle metadata and reads it back', async t => {
  const filePath = await temporaryHistoryPath(t);
  const jobs = [{
    id: 'brightdesk-operation-1',
    productId: 'pages',
    operation: 'install',
    format: 'nsis',
    state: 'completed',
    progress: 100,
    detail: 'Verified installer ready',
    attempts: 1,
    error: null,
    result: {
      version: '0.2.0',
      filename: 'Brightdesk-Pages-0.2.0-x64.exe',
      sizeBytes: 1234,
      sha256: 'a'.repeat(64),
      format: 'nsis',
      minimumOsVersion: '10.0.19045',
      verified: true,
      installationConfirmed: false,
      filePath: '/private/user/path/installer.exe'
    }
  }];

  assert.equal(writeProductOperationHistory(filePath, jobs), 1);
  const restored = readProductOperationHistory(filePath);
  assert.equal(restored.length, 1);
  assert.equal(restored[0].productId, 'pages');
  assert.equal(restored[0].result.verified, true);
  assert.equal(restored[0].result.minimumOsVersion, '10.0.19045');
  assert.equal(Object.hasOwn(restored[0].result, 'filePath'), false);
});

test('persists a pending hidden desktop-entry cleanup after a safe AppImage removal', async t => {
  const filePath = await temporaryHistoryPath(t);
  writeProductOperationHistory(filePath, [{
    id: 'brightdesk-operation-cleanup',
    productId: 'pages',
    operation: 'uninstall',
    state: 'completed',
    progress: 100,
    result: {
      registeredPathRemoved: true,
      desktopEntryCleanupPending: true,
      userDataPreserved: true
    }
  }]);

  const [job] = readProductOperationHistory(filePath);
  assert.equal(job.state, 'completed');
  assert.equal(job.result.registeredPathRemoved, true);
  assert.equal(job.result.desktopEntryCleanupPending, true);
  assert.equal(job.result.userDataPreserved, true);
});

test('unfinished operations are recovered as failed and retryable rather than successful', async t => {
  const filePath = await temporaryHistoryPath(t);
  writeProductOperationHistory(filePath, [{
    id: 'brightdesk-operation-2',
    productId: 'sheets',
    operation: 'update',
    format: 'pkg',
    state: 'running',
    progress: 45,
    detail: 'Downloading'
  }]);

  const [job] = readProductOperationHistory(filePath);
  assert.equal(job.state, 'failed');
  assert.match(job.error, /interrupted when Brightdesk closed/i);
  assert.equal(job.progress, 45);
});

test('rejects unknown products and keeps only the ten approved Brightdesk product IDs', async t => {
  const filePath = await temporaryHistoryPath(t);
  writeProductOperationHistory(filePath, [{
    id: 'brightdesk-operation-3', productId: 'brightdesk-ai',
    operation: 'install', state: 'completed'
  }]);
  assert.deepEqual(readProductOperationHistory(filePath), []);
});

test('caps local activity history at the configured maximum', async t => {
  const filePath = await temporaryHistoryPath(t);
  const jobs = Array.from({ length: MAX_HISTORY_ITEMS + 5 }, (_, index) => ({
    id: 'brightdesk-operation-' + index,
    productId: 'pages',
    operation: 'install',
    state: 'completed',
    progress: 100,
    attempts: 1
  }));
  assert.equal(writeProductOperationHistory(filePath, jobs), MAX_HISTORY_ITEMS);
  assert.equal(readProductOperationHistory(filePath).length, MAX_HISTORY_ITEMS);
});

test('does not follow symbolic links when reading an existing history file', async t => {
  if (process.platform === 'win32') return;
  const filePath = await temporaryHistoryPath(t);
  const outside = filePath + '.outside';
  await fs.writeFile(outside, JSON.stringify({ schemaVersion: 1, jobs: [] }));
  await fs.symlink(outside, filePath);
  assert.deepEqual(readProductOperationHistory(filePath), []);
});
