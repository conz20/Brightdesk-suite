'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');

test('the trusted main process exposes read-only OS installation state for the Suite', () => {
  const main = read('src/main.js');
  const preload = read('src/preload.js');
  assert.match(main, /ipcMain\.handle\('apps:installed-state'/);
  assert.match(main, /detectProductInstallations\(\{\s*platform: process\.platform,\s*architecture: process\.arch/);
  assert.match(preload, /listInstalledProducts:\s*\(\)\s*=>\s*ipcRenderer\.invoke\('apps:installed-state'\)/);
});

test('opening a separately installed product requires a fresh native installed-state confirmation', () => {
  const main = read('src/main.js');
  const preload = read('src/preload.js');
  assert.match(main, /ipcMain\.handle\('apps:open-installed'/);
  assert.match(main, /installation\?\.installed !== true/);
  assert.match(main, /return launchProduct\(requestedApplicationId/);
  assert.match(preload, /openInstalledProduct:\s*\(applicationId\)\s*=>\s*ipcRenderer\.invoke\('apps:open-installed',\s*applicationId\)/);
});

test('Linux AppImage launch uses the exact executable path confirmed by native detection', () => {
  const main = read('src/main.js');
  const launcher = read('src/product-launcher.js');
  assert.match(main, /installation\.source === 'linux-appimage-desktop-entry'[\s\S]{0,140}launchOptions\.appImagePath = installation\.installLocation/);
  assert.match(launcher, /options\.appImagePath[\s\S]{0,180}options\.lstat \\|\\| fs\.lstatSync/);
  assert.match(launcher, /kind: 'linux-appimage'/);
});

test('Apps shows Suite membership and OS installation as separate states', () => {
  const app = read('src/app.js');
  const html = read('src/index.html');
  assert.match(app, /stateChip\.textContent = !canInstall \? 'In development' : t\(isInstalled \? 'manager\.inWorkspace' : 'manager\.notInstalled'\)/);
  assert.match(app, /state\.osInstalledProducts\[item\.id\]/);
  assert.match(app, /Installed on this device/);
  assert.match(app, /Portable AppImage registered/);
  assert.ok(app.includes("openInstalled.textContent = isPortableAppImage ? 'Run AppImage' : 'Open installed app'"));
  assert.match(app, /Not installed on this device/);
  assert.match(app, /OS installation not confirmed/);
  assert.match(app, /portable installations that are not registered/);
  assert.match(app, /open\.textContent = 'Open in Suite'/);
  assert.ok(app.includes("openInstalled.textContent = isPortableAppImage ? 'Run AppImage' : 'Open installed app'"));
  assert.match(app, /window\.brightdesk\.openInstalledProduct\(item\.id\)/);
  assert.match(html, /id="refresh-app-status"/);
});

test('OS installation status is queried through the Suite only, not product runtime windows', () => {
  const app = read('src/app.js');
  assert.match(app, /if \(!launchAppId\) \{\s*try \{ await refreshInstalledProductStates/);
  assert.match(app, /function refreshInstalledProductStates/);
});
