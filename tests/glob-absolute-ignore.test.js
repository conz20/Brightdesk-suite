'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const glob = require('glob');

test('glob 7 honours an absolute ignore path when its root contains braces', () => {
  const temporaryDirectory = fs.mkdtempSync(
    path.join(os.tmpdir(), 'brightdesk-glob-absolute-ignore-')
  );
  const root = path.join(temporaryDirectory, 'root{7,8}');
  const privateDirectory = path.join(root, 'private');
  const excludedFile = path.join(privateDirectory, 'excluded.txt');
  const includedFile = path.join(privateDirectory, 'included.txt');

  fs.mkdirSync(privateDirectory, { recursive: true });
  fs.writeFileSync(excludedFile, 'private sample');
  fs.writeFileSync(includedFile, 'public sample');

  try {
    const matches = glob.sync('/**/*', {
      root,
      ignore: [excludedFile],
      nodir: true
    });
    const absoluteMatches = matches.map((match) => path.resolve(root, match));

    assert.ok(
      !absoluteMatches.includes(excludedFile),
      'an absolute ignore path must exclude the file under a brace-containing root'
    );
    assert.ok(
      absoluteMatches.includes(includedFile),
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

test('glob 7 honours an absolute directory ignore when its root contains brackets', () => {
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
    const matches = glob.sync('/**/*', {
      root,
      ignore: [path.join(privateDirectory, '**')],
      nodir: true
    });
    const absoluteMatches = matches.map((match) => path.resolve(root, match));

    assert.ok(
      !absoluteMatches.includes(excludedFile),
      'an absolute directory ignore must exclude descendants under a bracket-containing root'
    );
    assert.ok(
      absoluteMatches.includes(includedFile),
      'the same glob must keep a file outside the ignored directory'
    );
  } finally {
    fs.rmSync(temporaryDirectory, { recursive: true, force: true });
  }
});
