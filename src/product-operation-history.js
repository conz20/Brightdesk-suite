'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { PRODUCT_MANIFEST } = require('./product-launcher');

const SUPPORTED_OPERATIONS = new Set(['install', 'update', 'repair', 'uninstall']);
const SUPPORTED_FORMATS = new Set(['nsis', 'pkg', 'deb', 'appimage']);
const SUPPORTED_STATES = new Set(['queued', 'running', 'completed', 'failed', 'cancelled']);
const MAX_HISTORY_ITEMS = 50;

function safeText(value, maximum = 300) {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, maximum) : '';
}

function safeResult(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const result = {};
  for (const key of ['version', 'filename', 'sha256', 'format', 'stage', 'minimumOsVersion']) {
    if (typeof value[key] === 'string') result[key] = safeText(value[key], key === 'filename' ? 180 : 200);
  }
  for (const key of ['sizeBytes', 'verified', 'installationConfirmed', 'uninstalled', 'userDataPreserved', 'packageRemoved', 'registeredPathRemoved', 'desktopEntryCleanupPending', 'anotherInstallationRemains', 'installationStatusUnconfirmed']) {
    if (typeof value[key] === 'number' || typeof value[key] === 'boolean') result[key] = value[key];
  }
  return Object.keys(result).length ? Object.freeze(result) : null;
}

function sanitiseHistoryItem(item) {
  if (!item || typeof item !== 'object' || Array.isArray(item)
    || typeof item.id !== 'string' || !item.id.startsWith('brightdesk-operation-')
    || !Object.hasOwn(PRODUCT_MANIFEST, item.productId)
    || !SUPPORTED_OPERATIONS.has(item.operation)
    || !SUPPORTED_STATES.has(item.state)) {
    return null;
  }

  const format = item.format === null || item.format === undefined
    ? null
    : (SUPPORTED_FORMATS.has(item.format) ? item.format : null);
  let state = item.state;
  let error = safeText(item.error, 500) || null;
  let detail = safeText(item.detail, 300);

  if (state === 'queued' || state === 'running') {
    state = 'failed';
    detail = 'Interrupted';
    error = 'This operation was interrupted when Brightdesk closed. Retry it to continue.';
  }

  return Object.freeze({
    id: item.id,
    productId: item.productId,
    operation: item.operation,
    format,
    state,
    progress: Number.isFinite(item.progress) ? Math.max(0, Math.min(100, item.progress)) : 0,
    detail,
    attempts: Number.isSafeInteger(item.attempts) && item.attempts > 0 ? item.attempts : 0,
    cancelRequested: false,
    error,
    result: safeResult(item.result)
  });
}

function readProductOperationHistory(filePath) {
  if (typeof filePath !== 'string' || !path.isAbsolute(filePath)) {
    throw new TypeError('An absolute Brightdesk operation-history path is required.');
  }
  try {
    const metadata = fs.lstatSync(filePath);
    if (metadata.isSymbolicLink() || !metadata.isFile() || metadata.size > 256 * 1024) {
      return [];
    }
    const payload = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    if (!payload || payload.schemaVersion !== 1 || !Array.isArray(payload.jobs)) return [];
    return payload.jobs.map(sanitiseHistoryItem).filter(Boolean).slice(-MAX_HISTORY_ITEMS);
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    return [];
  }
}

function writeProductOperationHistory(filePath, jobs) {
  if (typeof filePath !== 'string' || !path.isAbsolute(filePath)) {
    throw new TypeError('An absolute Brightdesk operation-history path is required.');
  }
  if (!Array.isArray(jobs)) throw new TypeError('Brightdesk operation history must be an array.');

  const directory = path.dirname(filePath);
  fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
  const directoryInfo = fs.lstatSync(directory);
  if (directoryInfo.isSymbolicLink() || !directoryInfo.isDirectory()) {
    throw new Error('The Brightdesk operation-history folder must be a real directory.');
  }

  const safeJobs = jobs.map(sanitiseHistoryItem).filter(Boolean).slice(-MAX_HISTORY_ITEMS);
  const contents = JSON.stringify({ schemaVersion: 1, jobs: safeJobs }, null, 2) + '\n';
  const temporaryPath = path.join(directory, '.' + path.basename(filePath) + '.' + crypto.randomUUID() + '.tmp');

  try {
    fs.writeFileSync(temporaryPath, contents, { flag: 'wx', mode: 0o600 });
    fs.renameSync(temporaryPath, filePath);
    try { fs.chmodSync(filePath, 0o600); } catch {}
  } catch (error) {
    try { fs.unlinkSync(temporaryPath); } catch {}
    throw error;
  }

  return safeJobs.length;
}

module.exports = {
  MAX_HISTORY_ITEMS,
  sanitiseHistoryItem,
  readProductOperationHistory,
  writeProductOperationHistory
};
