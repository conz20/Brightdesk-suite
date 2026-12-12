'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const source = relative => fs.readFileSync(path.join(root, relative), 'utf8');

test('preload accepts only an approved product ID and optional fixed package format for downloads', () => {
  const preload = source('src/preload.js');
  assert.match(preload, /downloadProductInstaller:\s*\(applicationId,\s*format\s*=\s*null\)\s*=>\s*ipcRenderer\.invoke\('apps:download-installer',\s*applicationId,\s*format\)/);
  assert.match(preload, /openProductInstaller:\s*\(applicationId,\s*format\s*=\s*null\)\s*=>\s*ipcRenderer\.invoke\('apps:open-installer',\s*applicationId,\s*format\)/);
  assert.doesNotMatch(preload, /downloadProductInstaller:\s*\([^)]*(url|sha256|filename|size)/i);
});

test('main process resolves every installer field from the accepted signed manifest', () => {
  const main = source('src/main.js');
  assert.match(main, /ipcMain\.handle\('apps:download-installer'/);
  assert.match(main, /releaseCatalogueClient\.getVerifiedInstaller\(\s*requestedApplicationId,\s*process\.platform,\s*process\.arch,\s*requestedFormat\s*\)/);
  assert.match(main, /downloadVerifiedInstaller\(\{\s*installer,\s*destinationDirectory:\s*verifiedInstallerDirectory\s*\}\)/);
  assert.match(main, /path\.join\(app\.getPath\('downloads'\), 'Brightdesk Verified Installers'\)/);
  assert.doesNotMatch(main, /ipcMain\.handle\('apps:download-installer'[\s\S]{0,1200}payload\.(url|sha256|filename|sizeBytes)/);
});

test('Apps queues signed DEB and AppImage preparation using fixed product and format values', () => {
  const app = source('src/app.js');
  const main = source('src/main.js');
  assert.ok(app.includes("format: 'deb', label: updateAvailable ? 'Download DEB update' : 'Download DEB'"));
  assert.ok(app.includes("format: 'appimage', label: 'Download AppImage (portable)'"));
  assert.ok(app.includes('window.brightdesk.enqueueProductOperation({'));
  assert.ok(app.includes('format: option.format'));
  assert.ok(app.includes('renderProductOperationQueue'));
  assert.ok(main.includes('releaseCatalogueClient.getVerifiedInstaller('));
  assert.ok(main.includes('downloadVerifiedInstaller({'));
  assert.ok(main.includes('onProgress:'));
  assert.ok(app.includes('job.result?.verified === true'));
  assert.equal(app.includes('window.brightdesk.downloadProductInstaller('), false);
});

test('Open installer and Run AppImage remain customer-confirmed OS hand-offs', () => {
  const main = source('src/main.js');
  const preload = source('src/preload.js');
  const app = source('src/app.js');
  assert.ok(main.includes("ipcMain.handle('apps:open-installer'"));
  assert.ok(main.includes('openVerifiedInstaller({'));
  assert.ok(main.includes('dialog.showMessageBox(target, {'));
  assert.ok(main.includes("buttons: isAppImage ? ['Run AppImage', 'Cancel'] : ['Open installer', 'Cancel']"));
  assert.ok(main.includes('defaultId: 1'));
  assert.ok(main.includes('cancelId: 1'));
  assert.ok(main.includes('if (!isAppImage) return shell.openPath(filePath);'));
  assert.ok(main.includes("platform: 'linux'"));
  assert.ok(main.includes('appImagePath: filePath'));
  assert.ok(preload.includes('openProductInstaller: (applicationId, format = null)'));
  assert.ok(app.includes("open.textContent = job.result.format === 'appimage' ? 'Run AppImage' : 'Open installer';"));
  assert.ok(app.includes('installation is not yet confirmed'));
  assert.ok(app.includes('The verified installer was opened.'));
});

test('platform and architecture availability remains limited to verified native formats', () => {
  const client = source('src/release-catalogue-client.js');
  const downloader = source('src/release-installer-download.js');
  assert.ok(client.includes("platform === 'win32' && architecture === 'x64'"));
  assert.ok(client.includes("platform: 'windows-x64', format: 'nsis'"));
  assert.ok(client.includes("platform === 'darwin' && ['x64', 'arm64'].includes(architecture)"));
  assert.ok(client.includes("platform: 'macos-universal', format: 'pkg'"));
  assert.ok(client.includes("platform === 'linux' && architecture === 'x64'"));
  assert.ok(client.includes("['deb', 'appimage']"));
  assert.ok(downloader.includes("['appimage', { extension: '.AppImage' }]"));
});

test('installed app launch and native-state detection remain main-process only', () => {
  const main = source('src/main.js');
  const app = source('src/app.js');
  assert.match(main, /ipcMain\.handle\('apps:installed-state'/);
  assert.match(main, /ipcMain\.handle\('apps:open-installed'/);
  assert.match(main, /installation\?\.installed !== true/);
  assert.match(main, /installation\.source === 'linux-appimage-desktop-entry'[\s\S]{0,120}launchOptions\.appImagePath = installation\.installLocation/);
  assert.match(app, /Installed on this device/);
  assert.match(app, /OS installation not confirmed/);
  assert.ok(app.includes("openInstalled.textContent = isPortableAppImage ? 'Run AppImage' : 'Open installed app'"));
  assert.match(app, /open\.textContent = 'Open in Suite'/);
});


test('Apps only offers an update when the signed release is newer than a confirmed native install', () => {
  const app = source('src/app.js');
  assert.match(app, /function compareStableVersions/);
  assert.match(app, /function hasSignedProductUpdate/);
  assert.match(app, /compareStableVersions\(latest, installation\.version\) === 1/);
  assert.match(app, /updateChip\.textContent = versionLabels\.update \|\| 'Update available'/);
  assert.match(app, /label: updateAvailable \? 'Download DEB update' : 'Download DEB'/);
  assert.match(app, /label: updateAvailable \? 'Download update' : 'Download installer'/);
  assert.match(app, /installation\.source === 'linux-appimage-desktop-entry'/);
});


test('App Manager exposes stable product sorting without changing installation state', () => {
  const app = source('src/app.js');
  const html = source('src/index.html');
  assert.match(app, /sortAppCatalogue\(filterAppCatalogue/);
  assert.match(app, /app-manager-sort.*addEventListener/);
  assert.match(html, /id="app-manager-sort"/);
  assert.match(html, /value="in-suite-first"/);
  assert.match(html, /value="installed-first"/);
  assert.match(html, /value="updates-first"/);
});
