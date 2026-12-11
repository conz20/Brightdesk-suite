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
  assert.match(app, /const installations = await window\.brightdesk\.getProductInstallations\(\)/);
  assert.match(app, /state\.desktopInstallations = installations/);
  assert.match(app, /manager\.desktopDetected/);
  assert.match(app, /manager\.desktopNotDetected/);
  assert.match(app, /manager\.openDesktopApp/);
  assert.match(app, /window\.brightdesk\.openInstalledApplication\(item\.id\)/);
  assert.match(app, /manager\.openInSuite/);
  assert.match(app, /manager\.inWorkspace/);
});

test('Suite membership actions cannot be mistaken for desktop installation', () => {
  const app = read('src/app.js');
  const en = JSON.parse(read('src/languages/en-AU.json')).translations;
  assert.match(app, /t\(isInstalled \? 'manager\.remove' : 'manager\.install'\)/);
  assert.equal(en['manager.install'], 'Add to Suite');
  assert.equal(en['manager.remove'], 'Remove from Suite');
  assert.equal(en['manager.inWorkspace'], 'In your Suite');
  assert.equal(en['manager.notInstalled'], 'Not in your Suite');
});
test('desktop discovery labels are translated in every bundled interface language', () => {
  const locales = ['en-AU', 'de-DE', 'es-ES', 'fr-FR'];
  for (const locale of locales) {
    const translations = JSON.parse(read(`src/languages/${locale}.json`)).translations;
    for (const key of [
      'manager.desktopDetected',
      'manager.desktopNotDetected',
      'manager.openDesktopApp',
      'manager.openInSuite',
      'manager.install',
      'manager.remove',
      'manager.inWorkspace',
      'manager.notInstalled',
      'manager.searchLabel',
      'manager.searchPlaceholder',
      'manager.filterLabel',
      'manager.filterAll',
      'manager.filterInSuite',
      'manager.filterDesktopDetected',
      'manager.filterNotInSuite',
      'manager.view',
      'manager.gridView',
      'manager.listView',
      'manager.noSearchResults',
      'manager.detectionFailed',
      'manager.detectionUpdated',
      'manager.refreshing',
      'manager.refreshDetection'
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
  assert.match(readme, /No verified installer lifecycle is operational yet/);
  assert.match(readme, /GitHub release provider is not configured/);
  assert.match(readme, /Actual install, update, repair and uninstall workflows still require a signed no-login release catalogue/);
});

test('the Suite App Centre provides accessible search, status filters and grid/list views', () => {
  const html = read('src/index.html');
  const app = read('src/app.js');
  const css = read('src/styles.css');

  assert.match(html, /id="manager-controls"/);
  assert.match(html, /type="search" id="manager-search"/);
  assert.match(html, /id="manager-product-filter"/);
  assert.match(html, /aria-labelledby="manager-view-label"/);
  assert.match(html, /id="manager-grid-view" aria-pressed="true"/);
  assert.match(html, /id="manager-list-view" aria-pressed="false"/);
  assert.match(html, /id="manager-empty" role="status" aria-live="polite"/);
  assert.match(html, /id="manager-refresh-installations"/);
  assert.match(html, /id="manager-refresh-status" role="status" aria-live="polite"/);

  assert.match(app, /managerView: localStorage\.getItem\('brightdesk-manager-view'\) === 'list' \? 'list' : 'grid'/);
  assert.match(app, /managerQuery: ''/);
  assert.match(app, /managerFilter: 'all'/);
  assert.match(app, /const filteredCatalog = catalog\.filter/);
  assert.match(app, /grid\.classList\.toggle\('list-view', state\.managerView === 'list'\)/);
  assert.match(app, /manager-grid-view/);
  assert.match(app, /manager-list-view/);
  assert.match(app, /manager-controls'\)\.hidden = homeView/);
  assert.match(app, /localStorage\.setItem\('brightdesk-manager-view', state\.managerView\)/);
  assert.match(app, /state\.managerQuery = event\.target\.value/);
  assert.match(app, /state\.managerFilter = event\.target\.value/);
  assert.match(app, /async function refreshProductInstallations\(/);
  assert.match(app, /getProductInstallations\(\)/);
  assert.match(app, /manager-refresh-installations/);
  assert.match(app, /manager\.refreshing/);
  assert.match(app, /manager\.detectionUpdated/);
  assert.match(app, /\$\('manager-refresh-installations'\)\.addEventListener\('click', \(\) => \{\s*refreshProductInstallations\(\);/);
  assert.match(app, /if \(button\) button\.disabled = true/);
  assert.match(app, /if \(button\) button\.disabled = false/);

  assert.match(css, /\.manager-grid\.list-view/);
  assert.match(css, /\.manager-view-button:focus-visible/);
  assert.match(css, /\.manager-controls:not\(\[hidden\]\)/);
});

test('Home remains separate from manager search and view controls', () => {
  const app = read('src/app.js');
  assert.match(app, /const homeView = state\.view === 'home'/);
  assert.match(app, /\$\('manager-controls'\)\.hidden = homeView/);
  assert.match(app, /const query = homeView \? '' : state\.managerQuery/);
  assert.match(app, /const activeFilter = homeView \? 'all' : state\.managerFilter/);
});
