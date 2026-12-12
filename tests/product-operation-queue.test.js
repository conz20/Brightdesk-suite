'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { PRODUCT_MANIFEST } = require('../src/product-launcher');
const { createProductOperationQueue } = require('../src/product-operation-queue');

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

async function waitFor(predicate) {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (predicate()) return;
    await new Promise(resolve => setImmediate(resolve));
  }
  assert.fail('Timed out waiting for the operation queue.');
}

test('requires a valid executor and a bounded positive concurrency value', () => {
  assert.throws(() => createProductOperationQueue(), /executor/i);
  assert.throws(() => createProductOperationQueue({ execute: async () => {}, maxConcurrent: 0 }), /concurrency/i);
  assert.throws(() => createProductOperationQueue({ execute: async () => {}, maxConcurrent: 11 }), /concurrency/i);
});

test('accepts only the ten approved products and supported lifecycle operations', async () => {
  const queue = createProductOperationQueue({
    maxConcurrent: 10,
    execute: async job => ({ productId: job.productId, operation: job.operation })
  });

  const jobs = Object.keys(PRODUCT_MANIFEST).map(productId =>
    queue.enqueue({ productId, operation: 'install' })
  );

  assert.equal(jobs.length, 10);
  assert.deepEqual(jobs.map(job => job.productId), Object.keys(PRODUCT_MANIFEST));
  assert.throws(() => queue.enqueue({ productId: 'brightdesk-ai', operation: 'install' }), /approved product/i);
  assert.throws(() => queue.enqueue({ productId: 'pages', operation: 'publish' }), /unsupported operation/i);
  await queue.whenIdle();
  assert.ok(queue.list().every(job => job.state === 'completed'));
});

test('retains the requested package format in snapshots and across retries', async () => {
  let attempts = 0;
  const queue = createProductOperationQueue({
    execute: async job => {
      attempts += 1;
      if (attempts === 1) throw new Error('Temporary download failure');
      return { format: job.format };
    }
  });

  const job = queue.enqueue({ productId: 'pages', operation: 'install', format: 'nsis' });
  assert.equal(job.format, 'nsis');
  await queue.whenIdle();
  queue.retry(job.id);
  await queue.whenIdle();

  assert.equal(queue.get(job.id).format, 'nsis');
  assert.deepEqual(queue.get(job.id).result, { format: 'nsis' });
  assert.throws(() => queue.enqueue({ productId: 'pages', operation: 'install', format: 'zip' }), /format/i);
});

test('retains the requested installer format on a queued job and retry', async () => {
  let attempts = 0;
  const queue = createProductOperationQueue({
    execute: async job => {
      attempts += 1;
      if (attempts === 1) throw new Error('Temporary download failure');
      return { format: job.format };
    }
  });

  const job = queue.enqueue({ productId: 'pages', operation: 'install', format: 'nsis' });
  assert.equal(job.format, 'nsis');
  await queue.whenIdle();
  queue.retry(job.id);
  await queue.whenIdle();

  assert.equal(queue.get(job.id).format, 'nsis');
  assert.deepEqual(queue.get(job.id).result, { format: 'nsis' });
  assert.throws(() => queue.enqueue({ productId: 'sheets', operation: 'install', format: 'zip' }), /format/i);
});

test('rejects a second active lifecycle operation for the same product', async () => {
  const gate = deferred();
  const queue = createProductOperationQueue({ execute: () => gate.promise });
  queue.enqueue({ productId: 'pages', operation: 'install' });

  assert.throws(
    () => queue.enqueue({ productId: 'pages', operation: 'update' }),
    /already has an active operation/i
  );

  gate.resolve();
  await queue.whenIdle();
});

test('preserves FIFO order and never exceeds the configured concurrency', async () => {
  const started = [];
  const releases = new Map();
  let active = 0;
  let maximumActive = 0;
  const queue = createProductOperationQueue({
    maxConcurrent: 2,
    execute: job => {
      started.push(job.productId);
      active += 1;
      maximumActive = Math.max(maximumActive, active);
      const gate = deferred();
      releases.set(job.productId, gate);
      return gate.promise.finally(() => { active -= 1; });
    }
  });

  queue.enqueue({ productId: 'pages', operation: 'install' });
  queue.enqueue({ productId: 'sheets', operation: 'install' });
  queue.enqueue({ productId: 'notes', operation: 'install' });

  await waitFor(() => started.length === 2);
  assert.deepEqual(started, ['pages', 'sheets']);

  releases.get('pages').resolve();
  await waitFor(() => started.length === 3);
  assert.deepEqual(started, ['pages', 'sheets', 'notes']);

  releases.get('sheets').resolve();
  releases.get('notes').resolve();
  await queue.whenIdle();
  assert.equal(maximumActive, 2);
  assert.ok(queue.list().every(job => job.state === 'completed'));
});

test('reports monotonic progress and immutable snapshots', async () => {
  const observed = [];
  const queue = createProductOperationQueue({
    execute: async (_job, context) => {
      context.reportProgress(25, 'Downloading');
      context.reportProgress(70, 'Verifying');
      return { verified: true };
    },
    onChange: job => observed.push(job)
  });

  queue.enqueue({ productId: 'pages', operation: 'update' });
  await queue.whenIdle();

  const completed = queue.list()[0];
  assert.equal(completed.state, 'completed');
  assert.equal(completed.progress, 100);
  assert.deepEqual(completed.result, { verified: true });
  assert.ok(observed.some(job => job.progress === 25));
  assert.ok(observed.some(job => job.progress === 70));
  assert.ok(Object.isFrozen(completed));
});

test('does not cancel an uninstall after its native removal action has started', async () => {
  const gate = deferred();
  const started = deferred();
  const queue = createProductOperationQueue({
    execute: async () => {
      started.resolve();
      await gate.promise;
      return { uninstalled: true };
    }
  });

  const job = queue.enqueue({ productId: 'pages', operation: 'uninstall' });
  assert.equal(job.cancellable, false, 'the queue starts immediately when capacity is available');
  await started.promise;
  assert.equal(queue.get(job.id).cancellable, false);
  assert.equal(queue.cancel(job.id), false);

  gate.resolve();
  await queue.whenIdle();
  assert.equal(queue.get(job.id).state, 'completed');
  assert.equal(queue.get(job.id).result.uninstalled, true);
});

test('a queued uninstall can be cancelled before native removal begins', async () => {
  const blocker = deferred();
  const started = deferred();
  const queue = createProductOperationQueue({
    maxConcurrent: 1,
    execute: async job => {
      if (job.productId === 'pages') await blocker.promise;
      if (job.productId === 'sheets') started.resolve();
    }
  });

  queue.enqueue({ productId: 'pages', operation: 'install' });
  const uninstall = queue.enqueue({ productId: 'sheets', operation: 'uninstall' });
  assert.equal(uninstall.cancellable, true);
  assert.equal(queue.cancel(uninstall.id), true);
  blocker.resolve();
  await queue.whenIdle();

  assert.equal(queue.get(uninstall.id).state, 'cancelled');
  assert.equal(queue.get(uninstall.id).attempts, 0);
});

test('cancels a queued operation without starting it', async () => {
  const gate = deferred();
  const started = [];
  const queue = createProductOperationQueue({
    maxConcurrent: 1,
    execute: async job => {
      started.push(job.productId);
      if (job.productId === 'pages') await gate.promise;
    }
  });

  queue.enqueue({ productId: 'pages', operation: 'install' });
  queue.enqueue({ productId: 'sheets', operation: 'install' });
  await waitFor(() => started.length === 1);

  const queued = queue.list().find(job => job.productId === 'sheets');
  assert.equal(queue.cancel(queued.id), true);
  gate.resolve();
  await queue.whenIdle();

  assert.deepEqual(started, ['pages']);
  assert.equal(queue.get(queued.id).state, 'cancelled');
});

test('cancelling before the executor starts prevents it from running', async () => {
  let executed = false;
  const queue = createProductOperationQueue({
    execute: async () => { executed = true; }
  });

  const job = queue.enqueue({ productId: 'pages', operation: 'install' });
  assert.equal(queue.cancel(job.id), true);
  await queue.whenIdle();

  assert.equal(executed, false);
  assert.equal(queue.get(job.id).state, 'cancelled');
});

test('aborts a running operation and records it as cancelled', async () => {
  let started;
  const didStart = deferred();
  const queue = createProductOperationQueue({
    execute: (_job, { signal }) => new Promise((_resolve, reject) => {
      started = signal;
      didStart.resolve();
      signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
    })
  });

  const job = queue.enqueue({ productId: 'pages', operation: 'update' });
  await didStart.promise;
  assert.equal(queue.cancel(job.id), true);
  assert.equal(started.aborted, true);
  await queue.whenIdle();
  assert.equal(queue.get(job.id).state, 'cancelled');
});

test('records failures and retries the same operation safely', async () => {
  let attempts = 0;
  const queue = createProductOperationQueue({
    execute: async () => {
      attempts += 1;
      if (attempts === 1) throw new Error('Temporary installer failure');
      return { installed: true };
    }
  });

  const job = queue.enqueue({ productId: 'pages', operation: 'install' });
  await queue.whenIdle();
  assert.equal(queue.get(job.id).state, 'failed');
  assert.match(queue.get(job.id).error, /Temporary installer failure/);

  queue.retry(job.id);
  await queue.whenIdle();
  const retried = queue.get(job.id);
  assert.equal(retried.state, 'completed');
  assert.equal(retried.attempts, 2);
  assert.deepEqual(retried.result, { installed: true });
});

test('does not let late progress change a terminal job', async () => {
  let reportProgress;
  const queue = createProductOperationQueue({
    execute: async (_job, context) => {
      reportProgress = context.reportProgress;
      return { ok: true };
    }
  });

  const job = queue.enqueue({ productId: 'pages', operation: 'repair' });
  await queue.whenIdle();
  assert.equal(reportProgress(50), false);
  assert.equal(queue.get(job.id).progress, 100);
});
