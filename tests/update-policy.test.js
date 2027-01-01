'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { DEFAULT_UPDATE_SETTINGS, normalizeUpdateSettings, mayUpdateByItself } = require('../src/update-policy');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

test('updates start in manual mode, and only a known saved mode changes that', () => {
  const start = { mode: 'manual', declinedSuiteVersion: null };
  assert.deepEqual(DEFAULT_UPDATE_SETTINGS, start);
  assert.ok(Object.isFrozen(DEFAULT_UPDATE_SETTINGS));
  for (const saved of [undefined, null, {}, { mode: 'always', declinedSuiteVersion: '../x' }]) assert.deepEqual(normalizeUpdateSettings(saved), start);
  assert.deepEqual(normalizeUpdateSettings({ mode: 'automatic', declinedSuiteVersion: '0.2.0' }), { mode: 'automatic', declinedSuiteVersion: '0.2.0' });
});

test('settings saved by an earlier version cannot switch on automatic installation', () => {
  assert.equal(normalizeUpdateSettings({ autoCheck: true, autoDownload: true, autoInstall: true }).mode, 'manual');
});

test('the Suite updates itself only in automatic mode, and never to a version answered with Later', () => {
  assert.equal(mayUpdateByItself({ mode: 'manual' }, '0.2.0'), false);
  assert.equal(mayUpdateByItself({ mode: 'automatic' }, '0.2.0'), true);
  assert.equal(mayUpdateByItself({ mode: 'automatic', declinedSuiteVersion: '0.2.0' }, '0.2.0'), false);
  assert.equal(mayUpdateByItself({ mode: 'automatic', declinedSuiteVersion: '0.2.0' }, '0.3.0'), true);
});

function findUpdatesHandler(changes) {
  const main = read('src/main.js');
  const start = main.indexOf("ipcMain.handle('updates:find', ") + "ipcMain.handle('updates:find', ".length;
  return vm.runInNewContext(`(${main.slice(start, main.indexOf('\n});', start) + 2)})`, {
    applicationId: null, senderIsMain: () => true, app: { getVersion: () => '0.1.0' }, mayUpdateByItself, productDelivery: { isOn: false },
    findUpdates: async () => ({ suite: '0.2.0', products: { pages: '0.2.0' }, failed: 0 }),
    readUpdateSettings: async () => ({ mode: 'automatic', declinedSuiteVersion: null }), autoUpdater: {}, downloadedSuiteVersion: null, ...changes
  });
}

test('an automatic Suite update is mentioned only when it is ready; app updates are always mentioned', async () => {
  const suite = async changes => (await findUpdatesHandler(changes)({}, 'opened')).suite;
  assert.equal(await suite({}), null);
  assert.equal((await findUpdatesHandler({})({}, 'opened')).products.pages, '0.2.0');
  assert.equal(await suite({ downloadedSuiteVersion: '0.2.0' }), '0.2.0');
  assert.equal(await suite({ readUpdateSettings: async () => ({ mode: 'automatic', declinedSuiteVersion: '0.2.0' }) }), '0.2.0');
  assert.equal(await suite({ readUpdateSettings: async () => ({ mode: 'manual' }) }), '0.2.0');
  // A build that cannot update itself has to ask.
  assert.equal(await suite({ autoUpdater: undefined }), '0.2.0');
});

test('only automatic mode keeps looking while the Suite stays open', async () => {
  assert.equal(await findUpdatesHandler({ readUpdateSettings: async () => ({ mode: 'manual' }) })({}, 'timer'), null);
  assert.notEqual(await findUpdatesHandler({})({}, 'timer'), null);
});

test('the updater never downloads or installs before the saved choice has been compared', () => {
  const main = read('src/main.js');
  assert.ok(main.includes('Object.assign(autoUpdater, { autoDownload: false, autoInstallOnAppQuit: false, requestHeaders: UPDATE_REQUEST_HEADERS });'));
  assert.doesNotMatch(main, /autoUpdater\.auto(Download|InstallOnAppQuit) = true/);
  assert.match(main, /const installsOnClose = mayUpdateByItself\([^\n]*\n\s+autoUpdater\.autoInstallOnAppQuit = installsOnClose;/);
});

test('the choice between Manual and Automatic is inside the bell', () => {
  const html = read('src/index.html');
  const bell = html.slice(html.indexOf('id="notification-panel"'), html.indexOf('id="notification-list"'));
  assert.ok(bell.includes('id="update-settings-panel"'));
  assert.equal(html.split('id="update-settings-panel"').length - 1, 1);
  const ui = read('src/update-settings.js');
  for (const text of ['value="manual"', 'value="automatic"', 'id="update-check-now"']) assert.ok(ui.includes(text), text);
});
