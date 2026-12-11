'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { createReleaseAssetUrl } = require('../src/release-manifest-trust');
const { downloadVerifiedInstaller } = require('../src/release-installer-download');

const VERSION = '0.2.0';
const FILE = 'Brightdesk-Pages-0.2.0-x64.exe';

function installer(bytes, overrides = {}) {
  return {
    applicationId: 'pages',
    repository: 'Brightdesk-Pages',
    version: VERSION,
    platform: 'windows-x64',
    format: 'nsis',
    file: FILE,
    sizeBytes: bytes.length,
    sha256: createHash('sha256').update(bytes).digest('hex'),
    downloadUrl: createReleaseAssetUrl(VERSION, FILE),
    ...overrides
  };
}

async function temporaryDirectory(t) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'brightdesk-installer-download-'));
  t.after(() => fs.rm(directory, { recursive: true, force: true }));
  return directory;
}

function redirectingFetch(bytes, calls = []) {
  return async (url, options) => {
    calls.push({ url: String(url), options });
    if (calls.length === 1) {
      return new Response(null, {
        status: 302,
        headers: { location: 'https://release-assets.githubusercontent.com/brightdesk/test.exe' }
      });
    }
    return new Response(bytes, {
      status: 200,
      headers: { 'content-length': String(bytes.length) }
    });
  };
}

test('downloads the official asset, verifies byte size and SHA-256, then exposes it atomically', async t => {
  const directory = await temporaryDirectory(t);
  const bytes = Buffer.from('brightdesk verified installer content');
  const calls = [];
  const result = await downloadVerifiedInstaller({
    installer: installer(bytes),
    destinationDirectory: directory,
    fetchImpl: redirectingFetch(bytes, calls)
  });

  assert.equal(result.filename, FILE);
  assert.equal(result.version, VERSION);
  assert.equal(result.sizeBytes, bytes.length);
  assert.equal(result.sha256, createHash('sha256').update(bytes).digest('hex'));
  assert.equal(await fs.readFile(result.filePath, 'utf8'), bytes.toString('utf8'));
  assert.equal(calls.length, 2);
  assert.equal(calls[0].options.redirect, 'manual');
  assert.equal(calls[0].options.cache, 'no-store');
  const entries = await fs.readdir(directory);
  assert.deepEqual(entries, [FILE]);
});

test('rejects a hash mismatch and removes the partial download', async t => {
  const directory = await temporaryDirectory(t);
  const expected = Buffer.from('expected installer');
  const actual = Buffer.from('tampered installer');

  await assert.rejects(
    downloadVerifiedInstaller({
      installer: installer(expected),
      destinationDirectory: directory,
      fetchImpl: redirectingFetch(actual)
    }),
    /SHA-256 does not match/i
  );
  assert.deepEqual(await fs.readdir(directory), []);
});

test('refuses to reuse a symbolic link as an existing verified installer', async t => {
  if (process.platform === 'win32') return;
  const directory = await temporaryDirectory(t);
  const target = path.join(directory, 'installer-target.exe');
  await fs.writeFile(target, 'installer');
  await fs.symlink(target, path.join(directory, FILE));

  await assert.rejects(
    downloadVerifiedInstaller({
      installer: installer(Buffer.from('installer')),
      destinationDirectory: directory,
      fetchImpl: async () => { throw new Error('must not fetch'); }
    }),
    /does not match the signed manifest/i
  );
});

test('rejects a size mismatch and removes the partial download', async t => {
  const directory = await temporaryDirectory(t);
  const expected = Buffer.from('expected installer size');
  const shorter = Buffer.from('short');

  await assert.rejects(
    downloadVerifiedInstaller({
      installer: installer(expected),
      destinationDirectory: directory,
      fetchImpl: redirectingFetch(shorter)
    }),
    /byte size does not match/i
  );
  assert.deepEqual(await fs.readdir(directory), []);
});

test('rejects redirects to hosts outside the approved GitHub asset domains', async t => {
  const directory = await temporaryDirectory(t);
  const bytes = Buffer.from('installer');
  await assert.rejects(
    downloadVerifiedInstaller({
      installer: installer(bytes),
      destinationDirectory: directory,
      fetchImpl: async () => new Response(null, {
        status: 302,
        headers: { location: 'https://example.com/payload.exe' }
      })
    }),
    /untrusted installer download redirect/i
  );
  assert.deepEqual(await fs.readdir(directory), []);
});

test('rejects signed metadata that pairs a product ID with another product repository', async t => {
  const directory = await temporaryDirectory(t);
  const bytes = Buffer.from('installer');
  await assert.rejects(
    downloadVerifiedInstaller({
      installer: installer(bytes, { repository: 'Brightdesk-Sheets' }),
      destinationDirectory: directory,
      fetchImpl: async () => { throw new Error('must not fetch'); }
    }),
    /does not match an approved Brightdesk product ID/i
  );
  assert.deepEqual(await fs.readdir(directory), []);
});

test('rejects a URL that does not match the signed release filename and version', async t => {
  const directory = await temporaryDirectory(t);
  let calls = 0;
  await assert.rejects(
    downloadVerifiedInstaller({
      installer: installer(Buffer.from('installer'), { downloadUrl: 'https://example.com/anything.exe' }),
      destinationDirectory: directory,
      fetchImpl: async () => { calls += 1; throw new Error('must not fetch'); }
    }),
    /official Brightdesk release URL/i
  );
  assert.equal(calls, 0);
});

test('reuses an existing installer only after rechecking its signed size and digest', async t => {
  const directory = await temporaryDirectory(t);
  const bytes = Buffer.from('previous verified installer');
  await fs.writeFile(path.join(directory, FILE), bytes);
  let calls = 0;
  const result = await downloadVerifiedInstaller({
    installer: installer(bytes),
    destinationDirectory: directory,
    fetchImpl: async () => { calls += 1; throw new Error('No second download is expected.'); }
  });

  assert.equal(result.alreadyDownloaded, true);
  assert.equal(result.verified, true);
  assert.equal(result.sha256, createHash('sha256').update(bytes).digest('hex'));
  assert.equal(calls, 0);
});

test('refuses to overwrite an existing verified installer file', async t => {
  const directory = await temporaryDirectory(t);
  const bytes = Buffer.from('installer');
  await fs.writeFile(path.join(directory, FILE), 'tampered!');
  await assert.rejects(
    downloadVerifiedInstaller({
      installer: installer(bytes),
      destinationDirectory: directory,
      fetchImpl: redirectingFetch(bytes)
    }),
    /does not match the signed manifest/i
  );
  assert.equal(await fs.readFile(path.join(directory, FILE), 'utf8'), 'tampered!');
});

test('rejects unsafe filenames and non-stable or oversized package metadata', async t => {
  const directory = await temporaryDirectory(t);
  const bytes = Buffer.from('installer');
  const base = installer(bytes);
  for (const changed of [
    { file: '../escape.exe' },
    { version: '0.2.0-rc.1' },
    { sizeBytes: 0 },
    { sizeBytes: 5 * 1024 * 1024 * 1024 },
    { sha256: 'not-a-digest' }
  ]) {
    await assert.rejects(
      downloadVerifiedInstaller({
        installer: { ...base, ...changed },
        destinationDirectory: directory,
        fetchImpl: redirectingFetch(bytes)
      })
    );
  }
  assert.deepEqual(await fs.readdir(directory), []);
});
