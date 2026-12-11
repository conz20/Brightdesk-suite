'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const source = relative => fs.readFileSync(path.join(root, relative), 'utf8');

test('preload exposes only a product ID for verified installer downloads', () => {
  const preload = source('src/preload.js');
  assert.match(preload, /downloadProductInstaller:\s*\(applicationId\)\s*=>\s*ipcRenderer\.invoke\('apps:download-installer',\s*applicationId\)/);
  assert.match(preload, /architecture:\s*process\.arch/);
  assert.doesNotMatch(preload, /downloadProductInstaller:\s*\([^)]*(url|sha256|filename|size)/i);
});

test('main process resolves package metadata from its verified signed catalogue', () => {
  const main = source('src/main.js');
  assert.match(main, /ipcMain\.handle\('apps:download-installer'/);
  assert.match(main, /releaseCatalogueClient\.getVerifiedInstaller\(\s*requestedApplicationId,\s*process\.platform,\s*process\.arch\s*\)/);
  assert.match(main, /downloadVerifiedInstaller\(\{\s*installer,\s*destinationDirectory:\s*verifiedInstallerDirectory\s*\}\)/);
  assert.match(main, /path\.join\(app\.getPath\('downloads'\), 'Brightdesk Verified Installers'\)/);
  assert.doesNotMatch(main, /ipcMain\.handle\('apps:download-installer'[\s\S]{0,1000}payload\.(url|sha256|filename|sizeBytes)/);
});

test('Apps exposes download actions only after a signed catalogue has been accepted', () => {
  const app = source('src/app.js');
  assert.match(app, /state\.releaseCatalogue\?\.accepted === true && supportsVerifiedInstallerDownload\(\)/);
  assert.match(app, /download\.textContent = 'Download installer'/);
  assert.match(app, /window\.brightdesk\.downloadProductInstaller\(item\.id\)/);
  assert.match(app, /SHA-256 verified/);
  assert.match(app, /Choose Open installer when ready; Brightdesk has not installed it yet/);
  assert.match(app, /state\\.downloadedInstallers\\.has\\(item\\.id\\)/);
  assert.match(app, /openInstaller\\.textContent = 'Open installer'/);
  assert.match(app, /Brightdesk has not yet confirmed that the application is installed/);
});

test('platform download availability matches the current 11-by-6 release artifact matrix', () => {
  const client = source('src/release-catalogue-client.js');
  assert.match(client, /platform === 'win32' && architecture === 'x64'[\s\S]{0,100}windows-x64[\s\S]{0,80}nsis/);
  assert.match(client, /platform === 'darwin' && \['x64', 'arm64'\]\.includes\(architecture\)[\s\S]{0,100}macos-universal[\s\S]{0,80}pkg/);
  assert.match(client, /platform === 'linux' && architecture === 'x64'[\s\S]{0,100}linux-x64[\s\S]{0,80}deb/);
});


test('Open installer is a separate confirmation-gated action and never claims installation success', () => {
  const main = source('src/main.js');
  const preload = source('src/preload.js');
  const app = source('src/app.js');
  assert.match(main, /ipcMain\.handle\('apps:open-installer'/);
  assert.match(main, /openVerifiedInstaller\(\{/);
  assert.match(main, /dialog\.showMessageBox\(target,\s*\{/);
  assert.match(main, /buttons: \['Open installer', 'Cancel'\]/);
  assert.match(main, /defaultId: 1/);
  assert.match(main, /cancelId: 1/);
  assert.match(main, /openPath: filePath => shell\.openPath\(filePath\)/);
  assert.match(preload, /openProductInstaller:\s*\(applicationId\)\s*=>\s*ipcRenderer\.invoke\('apps:open-installer',\s*applicationId\)/);
  assert.match(app, /state\.downloadedInstallers\.has\(item\.id\)/);
  assert.match(app, /window\.brightdesk\.openProductInstaller\(item\.id\)/);
  assert.match(app, /Brightdesk has not yet confirmed that the application is installed/);
});
