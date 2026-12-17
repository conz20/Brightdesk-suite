'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const preload = fs.readFileSync(path.join(root, 'src', 'preload.js'), 'utf8');
const catalog = require('../src/app-catalog');

test('Electron preload accepts the launch ID for every approved Brightdesk product', () => {
  const declarationStart = preload.indexOf('const supportedApps = new Set([');
  assert.notEqual(declarationStart, -1, 'preload must declare the supported product launch IDs');

  const declarationEnd = preload.indexOf(']);', declarationStart);
  assert.notEqual(declarationEnd, -1, 'preload must close its supported product launch ID set');

  const declaration = preload.slice(declarationStart, declarationEnd);
  const supportedIds = [...declaration.matchAll(/'([^']+)'/g)].map((match) => match[1]);
  const approvedIds = catalog.map((product) => product.id);

  assert.deepEqual(
    supportedIds,
    approvedIds,
    'the preload allowlist must match the ten-product catalogue in its approved order'
  );
});

test('the actual Electron preload exposes the correct launch ID for all ten products', () => {
  const approvedIds = catalog.map((product) => product.id);

  for (const id of approvedIds) {
    let exposedApi;
    const electron = {
      contextBridge: {
        exposeInMainWorld(name, api) {
          assert.equal(name, 'brightdesk');
          exposedApi = api;
        }
      },
      ipcRenderer: {
        sendSync: () => '0.1.0',
        invoke: async () => null,
        on: () => undefined
      }
    };

    const sandbox = {
      require(name) {
        assert.equal(name, 'electron');
        return electron;
      },
      process: {
        argv: ['electron', `--brightdesk-app=${id}`],
        platform: 'darwin'
      }
    };

    vm.runInNewContext(preload, sandbox, { filename: 'src/preload.js' });
    assert.equal(exposedApi?.launchAppId, id, `preload must expose ${id} as its launch ID`);
  }
});

test('Electron main process routes only the ten approved product IDs', () => {
  const main = fs.readFileSync(path.join(root, 'src', 'main.js'), 'utf8');
  const { PRODUCT_MANIFEST } = require('../src/product-launcher');
  assert.ok(main.includes("const { launchProduct, PRODUCT_MANIFEST } = require('./product-launcher')"));
  assert.ok(main.includes('const supportedApplications = new Set(Object.keys(PRODUCT_MANIFEST));'));
  assert.deepEqual(Object.keys(PRODUCT_MANIFEST), catalog.map(product => product.id));
});

test('the Suite starts the separately installed product and never opens a copy inside itself', async () => {
  const main = fs.readFileSync(path.join(root, 'src', 'main.js'), 'utf8');
  const start = main.indexOf("ipcMain.handle('apps:open', ") + "ipcMain.handle('apps:open', ".length;
  const handlerSource = main.slice(start, main.indexOf('\n});', start) + 2);
  const launched = [];
  const context = {
    senderIsMain: () => true,
    supportedApplications: new Set(['pages']),
    process: { platform: 'linux', env: {} },
    app: { getPath: () => '/home/person' },
    BrowserWindow: function BrowserWindow() { throw new Error('The Suite opened its own window.'); },
    launchProduct: async id => {
      launched.push(id);
      if (launched.length > 1) throw new Error('Brightdesk Pages is not registered as an installed desktop application.');
      return { ok: true, applicationId: id };
    }
  };
  const open = vm.runInNewContext(`(${handlerSource})`, context);
  assert.equal((await open({}, 'pages')).ok, true);
  await assert.rejects(open({}, 'pages'), /not registered as an installed desktop application/);
  assert.deepEqual(launched, ['pages', 'pages']);
});
