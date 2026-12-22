'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const {
  getProductSourceRoot,
  requireProductModule,
  getProductFileService,
  getProductSessionPartition,
  createDesktopInstallerDownload
} = require('../src/product-runtime');

const products = {
  pages: '01-Brightdesk-Pages',
  sheets: '02-Brightdesk-Sheets',
  slides: '03-Brightdesk-Decks',
  notes: '04-Brightdesk-Notes',
  database: '05-Brightdesk-Database',
  forms: '06-Brightdesk-Forms',
  lists: '07-Brightdesk-Lists',
  planner: '08-Brightdesk-Planner',
  todo: '09-Brightdesk-To-Do',
  loop: '10-Brightdesk-Workspace'
};

test('all ten product source roots are resolved from the Suite root', () => {
  for (const [id, folder] of Object.entries(products)) {
    assert.equal(getProductSourceRoot(id, { repositoryRoot: '/suite', exists: candidate => candidate === path.join('/suite', folder, 'src') }), path.join('/suite', folder, 'src'));
  }
});

test('missing product submodules safely use the shared Suite file service', () => {
  const fallback = { openOfficeFile() {} };
  assert.equal(getProductFileService('notes', fallback, { exists: () => false }), fallback);
  assert.equal(getProductFileService('unapproved', fallback, { exists: () => true }), fallback);
});

test('product module loading is restricted to files inside the selected source folder', () => {
  assert.throws(() => requireProductModule('pages', '../../src/main.js', { repositoryRoot: '/suite', exists: () => true, load: () => ({}) }), /Invalid Brightdesk product module path/);
  assert.throws(() => requireProductModule('notes', 'file-service.js', { repositoryRoot: '/suite', exists: () => false, load: () => ({}) }), /not initialised/);
});

test('each standalone app uses a separate persistent renderer-data partition', () => {
  const partitions = Object.entries(products).map(([id]) => getProductSessionPartition(id));
  assert.equal(new Set(partitions).size, 10);
  assert.equal(getProductSessionPartition(null), 'persist:brightdesk-suite');
  assert.throws(() => getProductSessionPartition('../Pages'), /Unsupported/);
});

test('desktop downloads use the canonical Brightdesk owner and product installer names', () => {
  const expected = {
    pages: 'Brightdesk-Pages-1.2.3-universal.dmg',
    sheets: 'Brightdesk-Sheets-1.2.3-universal.dmg',
    slides: 'Brightdesk-Decks-1.2.3-universal.dmg',
    notes: 'Brightdesk-Notes-1.2.3-universal.dmg',
    database: 'Brightdesk-Database-1.2.3-universal.dmg',
    forms: 'Brightdesk-Forms-1.2.3-universal.dmg',
    lists: 'Brightdesk-Lists-1.2.3-universal.dmg',
    planner: 'Brightdesk-Planner-1.2.3-universal.dmg',
    todo: 'Brightdesk-To-Do-1.2.3-universal.dmg',
    loop: 'Brightdesk-Workspace-1.2.3-universal.dmg'
  };
  for (const [productId, fileName] of Object.entries(expected)) {
    const result = createDesktopInstallerDownload({ productId, platform: 'darwin', version: '1.2.3' });
    assert.equal(result.fileName, fileName);
    assert.equal(result.url, `https://github.com/conz20/Brightdesk-suite/releases/latest/download/${encodeURIComponent(fileName)}`);
  }
  // electron-builder names a 64-bit AppImage x86_64, not x64.
  for (const [platform, fileName] of [['win32', 'Brightdesk-To-Do-1.2.3-x64.exe'], ['linux', 'brightdesk-to-do-1.2.3-x86_64.AppImage']]) {
    assert.equal(createDesktopInstallerDownload({ productId: 'todo', platform, version: '1.2.3' }).fileName, fileName);
  }
  assert.throws(() => createDesktopInstallerDownload({ productId: 'unknown', platform: 'darwin', version: '1.2.3' }), /Unsupported/);
  assert.throws(() => createDesktopInstallerDownload({ productId: 'pages', platform: 'darwin', version: 'latest' }), /version/);
});
