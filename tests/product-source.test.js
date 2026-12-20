'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const {
  PRODUCT_SOURCE_FOLDERS,
  getProductSourceDirectory,
  resolveProductRendererPath
} = require('../src/product-source');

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

test('all ten approved application identifiers map to their standalone source folders', () => {
  assert.deepEqual(PRODUCT_SOURCE_FOLDERS, products);
  for (const [id, folder] of Object.entries(products)) {
    assert.equal(getProductSourceDirectory(id, { repositoryRoot: '/suite' }), path.join('/suite', folder));
  }
});

test('Suite product windows load the product-owned renderer when its source is present', () => {
  for (const [id, folder] of Object.entries(products)) {
    const expected = path.join('/suite', folder, 'src', 'index.html');
    const actual = resolveProductRendererPath(id, {
      repositoryRoot: '/suite',
      srcDirectory: '/suite/src',
      exists: candidate => candidate === expected
    });
    assert.equal(actual, expected, id);
  }
});

test('missing private or uninitialised submodules retain the safe Suite renderer fallback', () => {
  for (const id of Object.keys(products)) {
    const actual = resolveProductRendererPath(id, {
      repositoryRoot: '/suite',
      srcDirectory: '/suite/src',
      exists: () => false
    });
    assert.equal(actual, path.join('/suite/src', 'index.html'), id);
  }
});

test('unknown application identifiers cannot select an arbitrary source directory', () => {
  assert.equal(getProductSourceDirectory('../Notes', { repositoryRoot: '/suite' }), null);
  assert.equal(resolveProductRendererPath('unapproved', {
    repositoryRoot: '/suite',
    srcDirectory: '/suite/src',
    exists: () => true
  }), path.join('/suite/src', 'index.html'));
});

test('the Suite installer carries no product, and a product installer carries only its own', () => {
  const suiteManifest = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));
  const suiteFiles = suiteManifest.build.files;
  for (const folder of Object.values(products)) {
    assert.ok(!suiteFiles.includes(`${folder}/src/**/*`), `Suite installer must not include ${folder}`);
  }

  const configPath = path.join(__dirname, '..', 'electron-builder.app.config.js');
  const originalAppId = process.env.BRIGHTDESK_APP_ID;
  try {
    for (const [id, folder] of Object.entries(products)) {
      process.env.BRIGHTDESK_APP_ID = id;
      delete require.cache[configPath];
      const config = require(configPath);
      assert.ok(config.files.includes(`${folder}/src/**/*`), `${id} installer must include its source renderer`);
      for (const otherFolder of Object.values(products).filter(candidate => candidate !== folder)) {
        assert.ok(!config.files.includes(`${otherFolder}/src/**/*`), `${id} installer must not bundle ${otherFolder}`);
      }
    }
  } finally {
    if (originalAppId === undefined) delete process.env.BRIGHTDESK_APP_ID;
    else process.env.BRIGHTDESK_APP_ID = originalAppId;
    delete require.cache[configPath];
  }
});
