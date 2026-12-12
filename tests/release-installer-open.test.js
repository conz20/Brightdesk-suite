'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { createReleaseAssetUrl } = require('../src/release-manifest-trust');
const { openVerifiedInstaller } = require('../src/release-installer-open');

const FILE = 'Brightdesk-Pages-0.2.0-x64.exe';

function installer(bytes) {
  return {
    applicationId: 'pages',
    repository: 'Brightdesk-Pages',
    version: '0.2.0',
    platform: 'windows-x64',
    format: 'nsis',
    file: FILE,
    sizeBytes: bytes.length,
    sha256: createHash('sha256').update(bytes).digest('hex'),
    minimumOsVersion: '10.0.19045',
    downloadUrl: createReleaseAssetUrl('0.2.0', FILE)
  };
}


function appImageInstaller(bytes) {
  const filename = 'Brightdesk-Pages-0.2.0-x64.AppImage';
  return {
    applicationId: 'pages',
    repository: 'Brightdesk-Pages',
    version: '0.2.0',
    platform: 'linux-x64',
    format: 'appimage',
    file: filename,
    sizeBytes: bytes.length,
    sha256: createHash('sha256').update(bytes).digest('hex'),
    minimumOsVersion: '6.1.0',
    downloadUrl: createReleaseAssetUrl('0.2.0', filename)
  };
}

async function directory(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'brightdesk-installer-open-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  return root;
}

function fetchAsset(bytes) {
  return async url => {
    if (String(url) === 'https://github.com/conz20/Brightdesk-suite/releases/download/v0.2.0/' + FILE) {
      return new Response(null, {
        status: 302,
        headers: { location: 'https://release-assets.githubusercontent.com/verified/pages.exe' }
      });
    }
    if (String(url) === 'https://release-assets.githubusercontent.com/verified/pages.exe') {
      return new Response(bytes, {
        status: 200,
        headers: { 'content-length': String(bytes.length) }
      });
    }
    throw new Error('Unexpected test URL: ' + url);
  };
}

function fetchAppImageAsset(bytes) {
  const filename = 'Brightdesk-Pages-0.2.0-x64.AppImage';
  const assetUrl = createReleaseAssetUrl('0.2.0', filename);
  const redirectUrl = 'https://release-assets.githubusercontent.com/verified/' + filename;
  return async url => {
    if (String(url) === assetUrl) {
      return new Response(null, {
        status: 302,
        headers: { location: redirectUrl }
      });
    }
    if (String(url) === redirectUrl) {
      return new Response(bytes, {
        status: 200,
        headers: { 'content-length': String(bytes.length) }
      });
    }
    throw new Error('Unexpected AppImage URL: ' + url);
  };
}

test('downloads and verifies the installer, asks for confirmation, then opens only after approval', async t => {
  const root = await directory(t);
  const bytes = Buffer.from('verified Brightdesk installer');
  let confirmationCount = 0;
  const opened = [];

  const result = await openVerifiedInstaller({
    installer: installer(bytes),
    destinationDirectory: root,
    fetchImpl: fetchAsset(bytes),
    confirmOpen: async details => {
      confirmationCount += 1;
      assert.equal(details.filename, FILE);
      assert.equal(details.version, '0.2.0');
      return true;
    },
    openPath: async filePath => {
      opened.push(filePath);
      return '';
    }
  });

  assert.equal(result.ok, true);
  assert.equal(result.downloaded, true);
  assert.equal(result.verified, true);
  assert.equal(result.opened, true);
  assert.equal(result.installationConfirmed, false);
  assert.equal(confirmationCount, 1);
  assert.equal(opened.length, 1);
  assert.equal(await fs.readFile(opened[0], 'utf8'), bytes.toString('utf8'));
});

test('keeps a verified download but does not open it when the customer cancels', async t => {
  const root = await directory(t);
  const bytes = Buffer.from('verified Brightdesk installer');
  let openCount = 0;

  const result = await openVerifiedInstaller({
    installer: installer(bytes),
    destinationDirectory: root,
    fetchImpl: fetchAsset(bytes),
    confirmOpen: async () => false,
    openPath: async () => { openCount += 1; return ''; }
  });

  assert.equal(result.ok, true);
  assert.equal(result.verified, true);
  assert.equal(result.downloaded, true);
  assert.equal(result.opened, false);
  assert.equal(result.cancelled, true);
  assert.equal(result.installationConfirmed, false);
  assert.equal(openCount, 0);
  assert.equal(await fs.readFile(path.join(root, FILE), 'utf8'), bytes.toString('utf8'));
});

test('does not open an installer if verification or download fails', async t => {
  const root = await directory(t);
  const expected = Buffer.from('expected installer');
  const changed = Buffer.from('tampered installer');
  let confirmationCount = 0;
  let openCount = 0;

  await assert.rejects(
    openVerifiedInstaller({
      installer: installer(expected),
      destinationDirectory: root,
      fetchImpl: fetchAsset(changed),
      confirmOpen: async () => { confirmationCount += 1; return true; },
      openPath: async () => { openCount += 1; return ''; }
    }),
    /SHA-256 does not match/i
  );
  assert.equal(confirmationCount, 0);
  assert.equal(openCount, 0);
});

test('reports an operating-system open error without claiming installation', async t => {
  const root = await directory(t);
  const bytes = Buffer.from('verified Brightdesk installer');

  await assert.rejects(
    openVerifiedInstaller({
      installer: installer(bytes),
      destinationDirectory: root,
      fetchImpl: fetchAsset(bytes),
      confirmOpen: async () => true,
      openPath: async () => 'The operating system could not open the installer.'
    }),
    /could not open the installer/i
  );
});

test('rejects a missing confirmation or opener rather than opening automatically', async t => {
  const root = await directory(t);
  const bytes = Buffer.from('verified Brightdesk installer');

  await assert.rejects(
    openVerifiedInstaller({
      installer: installer(bytes),
      destinationDirectory: root,
      fetchImpl: fetchAsset(bytes),
      openPath: async () => ''
    }),
    /confirmation callback/i
  );
});


test('AppImage hand-off requires confirmation and opens the executable package', async t => {
  const root = await directory(t);
  const bytes = Buffer.from('Brightdesk portable AppImage bytes');
  let promptDetails;
  let openedPath;
  const result = await openVerifiedInstaller({
    installer: appImageInstaller(bytes),
    destinationDirectory: root,
    fetchImpl: fetchAppImageAsset(bytes),
    confirmOpen: async details => {
      promptDetails = details;
      return true;
    },
    openPath: async filePath => {
      openedPath = filePath;
      return '';
    }
  });

  assert.equal(promptDetails.format, 'appimage');
  assert.equal(result.opened, true);
  assert.equal(result.format, 'appimage');
  assert.equal(result.installationConfirmed, false);
  assert.equal(openedPath, path.join(root, 'Brightdesk-Pages-0.2.0-x64.AppImage'));
  assert.notEqual((await fs.stat(openedPath)).mode & 0o111, 0);
});
