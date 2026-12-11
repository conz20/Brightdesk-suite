'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  detectProductInstallation,
  listProductInstallations
} = require('../src/product-installation-discovery');

test('Windows detects a product registered in the current user Start Menu', () => {
  const shortcut = 'C:\\Users\\Brightdesk\\AppData\\Roaming\\Microsoft\\Windows\\Start Menu\\Programs\\Brightdesk\\Brightdesk Pages.lnk';
  const result = detectProductInstallation('pages', {
    platform: 'win32',
    homeDir: 'C:\\Users\\Brightdesk',
    env: { APPDATA: 'C:\\Users\\Brightdesk\\AppData\\Roaming', ProgramData: 'C:\\ProgramData' },
    exists: candidate => candidate === shortcut
  });

  assert.deepEqual(result, {
    detected: true,
    platform: 'win32',
    registration: 'start-menu-shortcut'
  });
});

test('Windows detects a product registered for all users', () => {
  const shortcut = 'C:\\ProgramData\\Microsoft\\Windows\\Start Menu\\Programs\\Brightdesk\\Brightdesk Sheets.lnk';
  const result = detectProductInstallation('sheets', {
    platform: 'win32',
    homeDir: 'C:\\Users\\Brightdesk',
    env: { APPDATA: 'C:\\Users\\Brightdesk\\AppData\\Roaming', ProgramData: 'C:\\ProgramData' },
    exists: candidate => candidate === shortcut
  });

  assert.equal(result.detected, true);
  assert.equal(result.registration, 'start-menu-shortcut');
});

test('macOS detects an app bundle in Applications for the current user or all users', () => {
  const bundleInfo = '/Applications/Brightdesk Decks.app/Contents/Info.plist';
  const result = detectProductInstallation('slides', {
    platform: 'darwin',
    homeDir: '/Users/brightdesk',
    exists: candidate => candidate === bundleInfo
  });

  assert.deepEqual(result, {
    detected: true,
    platform: 'darwin',
    registration: 'application-bundle'
  });
});

test('macOS detects an app bundle in the current user Applications folder', () => {
  const bundleInfo = '/Users/brightdesk/Applications/Brightdesk To Do.app/Contents/Info.plist';
  const result = detectProductInstallation('todo', {
    platform: 'darwin',
    homeDir: '/Users/brightdesk',
    exists: candidate => candidate === bundleInfo
  });

  assert.equal(result.detected, true);
});

test('Linux detects user and system desktop entries', () => {
  const desktopFile = '/usr/share/applications/org.brightdesk.workspace.desktop';
  const result = detectProductInstallation('loop', {
    platform: 'linux',
    homeDir: '/home/brightdesk',
    env: {},
    exists: candidate => candidate === desktopFile
  });

  assert.deepEqual(result, {
    detected: true,
    platform: 'linux',
    registration: 'desktop-entry'
  });
});

test('a missing desktop registration is reported as not detected without exposing a path', () => {
  const result = detectProductInstallation('planner', {
    platform: 'linux',
    homeDir: '/home/brightdesk',
    env: {},
    exists: () => false
  });

  assert.deepEqual(result, {
    detected: false,
    platform: 'linux',
    registration: null
  });
  assert.equal(Object.hasOwn(result, 'path'), false);
});

test('the inventory returns exactly the ten approved products', () => {
  const inventory = listProductInstallations({
    platform: 'linux',
    homeDir: '/home/brightdesk',
    env: {},
    exists: () => false
  });

  assert.deepEqual(Object.keys(inventory), [
    'pages', 'sheets', 'slides', 'notes', 'database',
    'forms', 'lists', 'planner', 'todo', 'loop'
  ]);
  assert.ok(Object.values(inventory).every(item => item.detected === false));
});

test('unknown products and unsupported operating systems are rejected', () => {
  assert.throws(
    () => detectProductInstallation('outlook', { platform: 'linux' }),
    /Unsupported Brightdesk product/
  );
  assert.throws(
    () => detectProductInstallation('pages', { platform: 'freebsd' }),
    /Unsupported operating system/
  );
});
