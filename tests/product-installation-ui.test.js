'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');

test('the Suite main process protects desktop discovery and launch IPC with its sender check', () => {
  const main = read('src/main.js');
  assert.match(main, /ipcMain\.handle\('apps:installations', event => \{[\s\S]*?if \(!senderIsMain\(event\)\)/);
  assert.match(main, /ipcMain\.handle\('apps:open-installed', async \(event, requestedApplicationId\) => \{[\s\S]*?if \(!senderIsMain\(event\)\)/);
  assert.match(main, /detectProductInstallation\(requestedApplicationId, options\)/);
  assert.match(main, /if \(!installation\.detected\)/);
  assert.match(main, /return launchProduct\(requestedApplicationId, options\)/);
});

test('the isolated preload exposes only the two narrow desktop manager operations', () => {
  const preload = read('src/preload.js');
  assert.match(preload, /getProductInstallations: \(\) => ipcRenderer\.invoke\('apps:installations'\)/);
  assert.match(preload, /openInstalledApplication: \(applicationId\) => ipcRenderer\.invoke\('apps:open-installed', applicationId\)/);
  assert.match(preload, /contextBridge\.exposeInMainWorld\('brightdesk'/);
});

test('the Apps manager presents Suite membership separately from desktop registration', () => {
  const app = read('src/app.js');
  assert.match(app, /desktopInstallations: null/);
  assert.match(app, /state\.desktopInstallations = await window\.brightdesk\.getProductInstallations\(\)/);
  assert.match(app, /manager\.desktopDetected/);
  assert.match(app, /manager\.desktopNotDetected/);
  assert.match(app, /manager\.openDesktopApp/);
  assert.match(app, /window\.brightdesk\.openInstalledApplication\(item\.id\)/);
  assert.match(app, /manager\.openInSuite/);
  assert.match(app, /manager\.inWorkspace/);
});

test('desktop discovery labels are translated in every bundled interface language', () => {
  const locales = ['en-AU', 'de-DE', 'es-ES', 'fr-FR'];
  for (const locale of locales) {
    const translations = JSON.parse(read(`src/languages/${locale}.json`)).translations;
    for (const key of [
      'manager.desktopDetected',
      'manager.desktopNotDetected',
      'manager.openDesktopApp',
      'manager.openInSuite'
    ]) {
      assert.equal(typeof translations[key], 'string', `${locale} is missing ${key}`);
      assert.ok(translations[key].length > 0, `${locale} has an empty ${key}`);
    }
  }
});

test('desktop detection reports standard-location discovery, not cryptographic verification', () => {
  const discovery = read('src/product-installation-discovery.js');
  assert.match(discovery, /application-bundle/);
  assert.match(discovery, /start-menu-shortcut/);
  assert.match(discovery, /desktop-entry/);
  assert.match(discovery, /registration: detected \? registration : null/);
  assert.doesNotMatch(discovery, /verified:\s*true/);
  assert.doesNotMatch(discovery, /version:/);
});

test('the README records discovery limits and keeps install lifecycle actions gated', () => {
  const readme = read('README.md');
  assert.match(readme, /standard Windows Start Menu, macOS Applications or Linux desktop-entry locations/);
  assert.match(readme, /does not verify the installed app's version, signature, package integrity or update eligibility/);
  assert.match(readme, /Install, update, repair and uninstall controls remain unavailable/);
});
