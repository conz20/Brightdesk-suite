'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const glob = require('glob');

test('glob 7 honours a root-relative absolute ignore when cwd contains braces', () => {
  const temporaryDirectory = fs.mkdtempSync(
    path.join(os.tmpdir(), 'brightdesk-glob-absolute-ignore-')
  );
  const root = path.join(temporaryDirectory, 'root{7,8}');
  const excludedFile = path.join(root, 'skip.log');
  const includedFile = path.join(root, 'keep.txt');

  fs.mkdirSync(root, { recursive: true });
  fs.writeFileSync(excludedFile, 'private sample');
  fs.writeFileSync(includedFile, 'public sample');

  try {
    const matches = glob.sync('*', {
      cwd: root,
      root,
      ignore: ['/skip.log'],
      nodir: true
    });

    assert.ok(
      !matches.includes('skip.log'),
      'an absolute ignore rooted at / must exclude the corresponding file under a brace-containing root'
    );
    assert.ok(
      matches.includes('keep.txt'),
      'the same glob must keep a neighbouring non-ignored file'
    );
  } finally {
    fs.rmSync(temporaryDirectory, { recursive: true, force: true });
  }
});

test('glob 7 keeps relative ignore patterns working when cwd contains braces', () => {
  const temporaryDirectory = fs.mkdtempSync(
    path.join(os.tmpdir(), 'brightdesk-glob-relative-ignore-')
  );
  const cwd = path.join(temporaryDirectory, 'root{7,8}');
  const privateDirectory = path.join(cwd, 'private');
  const excludedFile = path.join(privateDirectory, 'excluded.txt');
  const includedFile = path.join(privateDirectory, 'included.txt');

  fs.mkdirSync(privateDirectory, { recursive: true });
  fs.writeFileSync(excludedFile, 'private sample');
  fs.writeFileSync(includedFile, 'public sample');

  try {
    const matches = glob.sync('**/*', {
      cwd,
      ignore: ['private/excluded.txt'],
      nodir: true
    });

    assert.ok(!matches.includes('private/excluded.txt'));
    assert.ok(matches.includes('private/included.txt'));
  } finally {
    fs.rmSync(temporaryDirectory, { recursive: true, force: true });
  }
});

test('glob 7 honours an absolute subtree ignore when cwd contains brackets', () => {
  const temporaryDirectory = fs.mkdtempSync(
    path.join(os.tmpdir(), 'brightdesk-glob-bracket-ignore-')
  );
  const root = path.join(temporaryDirectory, 'root[7]');
  const privateDirectory = path.join(root, 'private');
  const excludedFile = path.join(privateDirectory, 'excluded.txt');
  const includedFile = path.join(root, 'included.txt');

  fs.mkdirSync(privateDirectory, { recursive: true });
  fs.writeFileSync(excludedFile, 'private sample');
  fs.writeFileSync(includedFile, 'public sample');

  try {
    const matches = glob.sync('**/*', {
      cwd: root,
      root,
      ignore: ['/private/**'],
      nodir: true
    });

    assert.ok(
      !matches.includes('private/excluded.txt'),
      'an absolute directory ignore must exclude descendants under a bracket-containing root'
    );
    assert.ok(
      matches.includes('included.txt'),
      'the same glob must keep a file outside the ignored directory'
    );
  } finally {
    fs.rmSync(temporaryDirectory, { recursive: true, force: true });
  }
});

test('glob 7 keeps full absolute ignores working beneath a brace-containing root', () => {
  const temporaryDirectory = fs.mkdtempSync(
    path.join(os.tmpdir(), 'brightdesk-glob-full-absolute-ignore-')
  );
  const root = path.join(temporaryDirectory, 'root{7,8}');
  const excludedFile = path.join(root, 'skip.log');
  const includedFile = path.join(root, 'keep.txt');

  fs.mkdirSync(root, { recursive: true });
  fs.writeFileSync(excludedFile, 'private sample');
  fs.writeFileSync(includedFile, 'public sample');

  try {
    const matches = glob.sync('/**/*', {
      root,
      ignore: [excludedFile],
      nodir: true
    });
    const absoluteMatches = matches.map((match) => path.resolve(root, match));

    assert.ok(!absoluteMatches.includes(excludedFile));
    assert.ok(absoluteMatches.includes(includedFile));
  } finally {
    fs.rmSync(temporaryDirectory, { recursive: true, force: true });
  }
});
