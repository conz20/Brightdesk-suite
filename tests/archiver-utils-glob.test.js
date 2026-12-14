'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

// ExcelJS -> archiver -> archiver-utils / zip-stream -> archiver-utils pull in glob.
// package.json overrides archiver-utils' glob to a release patched for
// GHSA-c6wh-w8c3-cv3g (absolute `ignore` patterns bypassed when cwd contains braces).
const exceljsDir = path.dirname(require.resolve('exceljs/package.json'));
const archiverDir = path.dirname(require.resolve('archiver/package.json', { paths: [exceljsDir] }));
const zipStreamDir = path.dirname(require.resolve('zip-stream/package.json', { paths: [archiverDir] }));
const archiverUtilsDirs = [archiverDir, zipStreamDir].map((from) =>
  path.dirname(require.resolve('archiver-utils/package.json', { paths: [from] })));

function version(dir, name) {
  const manifest = require.resolve(`${name}/package.json`, { paths: [dir] });
  return JSON.parse(fs.readFileSync(manifest, 'utf8')).version;
}

function atLeast(actual, minimum) {
  const a = actual.split('.').map(Number);
  const b = minimum.split('.').map(Number);
  for (let i = 0; i < 3; i += 1) if (a[i] !== b[i]) return a[i] > b[i];
  return true;
}

test('every archiver-utils copy in the ExcelJS chain resolves a patched glob', () => {
  assert.equal(archiverUtilsDirs.length, 2);
  for (const dir of archiverUtilsDirs) {
    const glob = version(dir, 'glob');
    assert.ok(atLeast(glob, '14.0.9'), `${dir} resolves glob ${glob}, which is affected by GHSA-c6wh-w8c3-cv3g`);
  }
});

test('archiver-utils file.expand still works with the patched glob, including a cwd with braces', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bd-glob-{a,b}-'));
  try {
    fs.mkdirSync(path.join(root, 'sub'));
    for (const name of ['one.xml', 'two.xml', 'skip.txt', path.join('sub', 'three.xml')]) {
      fs.writeFileSync(path.join(root, name), 'x');
    }
    for (const dir of archiverUtilsDirs) {
      const utils = require(dir);
      const found = utils.file.expand({ cwd: root }, '**/*.xml').map((p) => p.split(path.sep).join('/')).sort();
      assert.deepEqual(found, ['one.xml', 'sub/three.xml', 'two.xml']);
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
