'use strict';

const { PRODUCT_MANIFEST } = require('./product-launcher');

const APPROVED_PRODUCT_IDS = new Set(Object.keys(PRODUCT_MANIFEST));
const SUPPORTED_OPERATIONS = new Set(['install', 'update', 'repair', 'uninstall']);
const MAX_PRODUCT_COUNT = APPROVED_PRODUCT_IDS.size;

function operationError(message) {
  return new Error(message);
}

function normaliseError(error) {
  const message = typeof error === 'string'
    ? error
    : typeof error?.message === 'string'
      ? error.message
      : 'The Brightdesk operation failed.';
  const trimmed = message.replace(/\s+/g, ' ').trim();
  return (trimmed || 'The Brightdesk operation failed.').slice(0, 500);
}

function createProductOperationQueue({
  execute,
  maxConcurrent = 2,
  onChange = () => {},
  initialJobs = []
} = {}) {
  if (typeof execute !== 'function') {
    throw operationError('A product operation executor is required.');
  }
  if (!Number.isSafeInteger(maxConcurrent)
    || maxConcurrent < 1
    || maxConcurrent > MAX_PRODUCT_COUNT) {
    throw operationError('Product operation concurrency must be an integer from 1 to 10.');
  }
  if (typeof onChange !== 'function') {
    throw operationError('The product operation change listener must be a function.');
  }

  const jobs = new Map();
  const pending = [];
  const runningProducts = new Set();
  const idleWaiters = new Set();
  let nextJobNumber = 1;

  for (const saved of Array.isArray(initialJobs) ? initialJobs : []) {
    if (!saved || typeof saved.id !== 'string'
      || typeof saved.productId !== 'string'
      || !APPROVED_PRODUCT_IDS.has(saved.productId)
      || !SUPPORTED_OPERATIONS.has(saved.operation)
      || !['queued', 'running', 'completed', 'failed', 'cancelled'].includes(saved.state)) continue;
    const match = /-(\d+)$/.exec(saved.id);
    if (match) nextJobNumber = Math.max(nextJobNumber, Number(match[1]) + 1);
    const interrupted = saved.state === 'queued' || saved.state === 'running';
    jobs.set(saved.id, {
      id: saved.id,
      productId: saved.productId,
      operation: saved.operation,
      format: saved.format ?? null,
      cancellable: saved.operation !== 'uninstall',
      state: interrupted ? 'failed' : saved.state,
      progress: Number.isFinite(saved.progress) ? Math.max(0, Math.min(100, saved.progress)) : 0,
      detail: interrupted ? 'Interrupted' : (typeof saved.detail === 'string' ? saved.detail : ''),
      attempts: Number.isSafeInteger(saved.attempts) && saved.attempts >= 0 ? saved.attempts : 0,
      cancelRequested: false,
      error: interrupted
        ? 'This operation was interrupted when Brightdesk closed. Retry it to continue.'
        : (typeof saved.error === 'string' ? saved.error : null),
      result: saved.result ?? null,
      controller: null
    });
  }

  function snapshot(job) {
    return Object.freeze({
      id: job.id,
      productId: job.productId,
      operation: job.operation,
      format: job.format,
      cancellable: job.cancellable !== false,
      state: job.state,
      progress: job.progress,
      detail: job.detail,
      attempts: job.attempts,
      cancelRequested: job.cancelRequested,
      error: job.error,
      result: job.result
    });
  }

  function list() {
    return [...jobs.values()].map(snapshot);
  }

  function notify(job) {
    try {
      onChange(snapshot(job), list());
    } catch {
      // A view update must not interrupt an install or recovery operation.
    }
  }

  function isIdle() {
    return pending.length === 0 && runningProducts.size === 0;
  }

  function resolveIdleWaiters() {
    if (!isIdle()) return;
    for (const resolve of idleWaiters) resolve();
    idleWaiters.clear();
  }

  function whenIdle() {
    if (isIdle()) return Promise.resolve();
    return new Promise(resolve => idleWaiters.add(resolve));
  }

  function hasActiveOperation(productId, exceptId = null) {
    return [...jobs.values()].some(job =>
      job.id !== exceptId
      && job.productId === productId
      && (job.state === 'queued' || job.state === 'running')
    );
  }

  function reportProgress(job, progress, detail) {
    if (job.state !== 'running') return false;
    if (typeof progress !== 'number'
      || !Number.isFinite(progress)
      || progress < 0
      || progress > 100) {
      throw operationError('Operation progress must be a number from 0 to 100.');
    }
    if (progress < job.progress) {
      throw operationError('Operation progress cannot move backwards.');
    }
    if (detail !== undefined && typeof detail !== 'string') {
      throw operationError('Operation progress detail must be text.');
    }

    job.progress = progress;
    if (detail !== undefined) job.detail = detail.slice(0, 300);
    notify(job);
    return true;
  }

  function finish(job, state, values = {}) {
    job.state = state;
    Object.assign(job, values);
    notify(job);
  }

  function start(job) {
    const controller = new AbortController();
    job.controller = controller;
    runningProducts.add(job.productId);
    job.attempts += 1;
    job.cancelRequested = false;
    job.error = null;
    job.result = null;
    finish(job, 'running', { detail: 'Starting' });

    Promise.resolve()
      .then(() => {
        if (controller.signal.aborted) return undefined;
        return execute(snapshot(job), {
          signal: controller.signal,
          reportProgress: (progress, detail) => reportProgress(job, progress, detail)
        });
      })
      .then(result => {
        if (controller.signal.aborted) {
          finish(job, 'cancelled', { detail: 'Cancelled' });
        } else {
          finish(job, 'completed', {
            progress: 100,
            detail: 'Completed',
            result: result === undefined ? null : result
          });
        }
      })
      .catch(error => {
        if (controller.signal.aborted || error?.code === 'BRIGHTDESK_USER_CANCELLED') {
          finish(job, 'cancelled', { detail: 'Cancelled' });
        } else {
          finish(job, 'failed', {
            detail: 'Failed',
            error: normaliseError(error)
          });
        }
      })
      .finally(() => {
        delete job.controller;
        runningProducts.delete(job.productId);
        pump();
      });
  }

  function pump() {
    while (runningProducts.size < maxConcurrent && pending.length > 0) {
      const job = pending.shift();
      if (!job || job.state !== 'queued') continue;
      if (runningProducts.has(job.productId)) {
        pending.unshift(job);
        break;
      }
      start(job);
    }
    resolveIdleWaiters();
  }

  function enqueue({ productId, operation, format = null } = {}) {
    if (typeof productId !== 'string' || !APPROVED_PRODUCT_IDS.has(productId)) {
      throw operationError('Only an approved product in the Brightdesk catalogue can be queued.');
    }
    if (typeof operation !== 'string' || !SUPPORTED_OPERATIONS.has(operation)) {
      throw operationError('Unsupported operation for this Brightdesk product.');
    }
    if (format !== null && !['nsis', 'pkg', 'deb', 'appimage'].includes(format)) {
      throw operationError('The requested Brightdesk installer format is not supported.');
    }
    if (format !== null && !['nsis', 'pkg', 'deb', 'appimage'].includes(format)) {
      throw operationError('The requested Brightdesk installer format is not supported.');
    }
    if (hasActiveOperation(productId)) {
      throw operationError('This Brightdesk product already has an active operation.');
    }

    const job = {
      id: 'brightdesk-operation-' + nextJobNumber++,
      productId,
      operation,
      format,
      cancellable: operation !== 'uninstall',
      state: 'queued',
      progress: 0,
      detail: 'Waiting',
      attempts: 0,
      cancelRequested: false,
      error: null,
      result: null,
      controller: null
    };

    jobs.set(job.id, job);
    pending.push(job);
    notify(job);
    pump();
    return snapshot(job);
  }

  function cancel(id) {
    const job = jobs.get(id);
    if (!job || !['queued', 'running'].includes(job.state)) return false;

    if (job.state === 'queued') {
      const index = pending.indexOf(job);
      if (index >= 0) pending.splice(index, 1);
      finish(job, 'cancelled', { detail: 'Cancelled' });
      pump();
      return true;
    }

    if (job.cancellable === false) return false;
    job.cancelRequested = true;
    notify(job);
    job.controller?.abort();
    return true;
  }

  function retry(id) {
    const job = jobs.get(id);
    if (!job) throw operationError('The Brightdesk operation could not be found.');
    if (!['failed', 'cancelled'].includes(job.state)) {
      throw operationError('Only a failed or cancelled operation can be retried.');
    }
    if (hasActiveOperation(job.productId, job.id)) {
      throw operationError('This Brightdesk product already has an active operation.');
    }

    job.state = 'queued';
    job.progress = 0;
    job.detail = 'Waiting to retry';
    job.cancelRequested = false;
    job.error = null;
    job.result = null;
    pending.push(job);
    notify(job);
    pump();
    return snapshot(job);
  }

  function get(id) {
    const job = jobs.get(id);
    return job ? snapshot(job) : null;
  }

  return Object.freeze({ enqueue, cancel, retry, get, list, whenIdle });
}

module.exports = {
  createProductOperationQueue,
  APPROVED_PRODUCT_IDS,
  SUPPORTED_OPERATIONS
};
