'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const preload = fs.readFileSync(path.join(root, 'src', 'preload.js'), 'utf8');
const main = fs.readFileSync(path.join(root, 'src', 'main.js'), 'utf8');
const builderConfig = fs.readFileSync(path.join(root, 'electron-builder.app.config.js'), 'utf8');
const packageManifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const presentation = fs.readFileSync(path.join(root, 'src', 'presentation-manager.js'), 'utf8');

const productApis = [
  ['armSpeechMicrophone', 'speech:arm-microphone', 'pages'],
  ['disarmSpeechMicrophone', 'speech:disarm-microphone', 'pages'],
  ['readDocxSourceModel', 'docx:read-source-model', 'pages'],
  ['bindDocxSourceParagraphs', 'docx:bind-source-paragraphs', 'pages'],
  ['listRecoveries', 'recovery:list', 'pages'],
  ['saveRecovery', 'recovery:save', 'pages'],
  ['readRecovery', 'recovery:read', 'pages'],
  ['deleteRecovery', 'recovery:delete', 'pages'],
  ['startPresentation', 'presentation:start', 'slides'],
  ['onPresentationEnded', 'presentation:ended', 'slides'],
  ['downloadDesktopInstaller', 'downloads:desktop-installer', 'lists'],
  ['openVoiceConversionManager', 'brightdesk:voice-conversion:open-manager', 'suite']
];

test('Suite preload exposes every product-owned feature bridge', () => {
  for (const [method] of productApis) {
    assert.match(preload, new RegExp('\\b' + method + '\\b'), `Missing preload bridge: ${method}`);
  }
});

test('all product-owned invoke channels are registered by the Suite main process', () => {
  for (const [method, channel] of productApis) {
    if (channel === 'presentation:ended') {
      assert.match(preload, /ipcRenderer\.on\('presentation:ended'/);
      assert.match(presentation, /webContents\.send\('presentation:ended'/);
    } else {
      if (channel === 'brightdesk:voice-conversion:open-manager') {
        assert.match(main, /createVoiceManagerHost/);
        assert.match(main, /getMainWindow: \(\) => mainWindow/);
      } else {
        assert.ok(
          main.includes(`ipcMain.handle('${channel}'`) || main.includes(`ipcMain.on('${channel}'`),
          `Missing IPC handler: ${channel}`
        );
      }
    }
  }
});

test('Pages, Decks and Lists feature handlers are bound to their owning product window', () => {
  assert.match(main, /senderIsProduct\(event, 'pages'\)/);
  assert.match(main, /senderIsProduct\(event, 'slides'\)/);
  assert.match(main, /senderIsProduct\(event, 'lists'\)/);
  assert.match(main, /senderIsMainFrame\(event\)/);
});

test('Suite file and project dialogs use the selected product repository file service', () => {
  assert.ok((main.match(/getProductFileServiceForEvent\(event\)/g) || []).length >= 5);
  assert.match(main, /retainDocxPackage/);
  assert.match(main, /retainDocxModel/);
});

test('Suite installer builds and stages the shared native voice runtime', () => {
  assert.ok(packageManifest.dependencies['@brightdesk/voice'].endsWith('#dba346cb00b9458cceb9735fea2d181a4b059301'));
  assert.ok(builderConfig.includes('@brightdesk/voice/prepare-native-host'));
  assert.ok(builderConfig.includes('release/voice-runtime'));
  assert.ok(builderConfig.includes("to: 'native-host'"));
});


test('Suite voice manager receives the initialized Electron module', () => {
  assert.match(main, /^const electron = require\('electron'\);$/m);
  assert.match(main, /const \{ app, BrowserWindow, Menu, ipcMain, dialog, Notification, screen, shell \} = electron;/);
  assert.match(main, /createVoiceManagerHost\(\{\s*electron,/);
});
