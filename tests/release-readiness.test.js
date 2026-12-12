'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { versionAtLeast, runPreflight, APPROVED_IDS } = require('../scripts/release-preflight');
const { verifyArtifacts } = require('../scripts/verify-release-artifacts');

test('version comparison handles major, minor and patch versions', () => {
  assert.equal(versionAtLeast('24.0.0', '24.0.0'), true);
  assert.equal(versionAtLeast('24.1.0', '24.0.0'), true);
  assert.equal(versionAtLeast('23.99.99', '24.0.0'), false);
  assert.equal(versionAtLeast('24.0.0', '24.1.0'), false);
});

test('release preflight blocks an old runtime before validating the dependency lock', () => {
  const root = path.resolve(__dirname, '..');
  const result = runPreflight({ rootDir: root, nodeVersion: '22.16.0', platform: 'linux' });
  assert.equal(result.ready, false);
  assert.ok(result.blockers.some(item => item.name === 'Node.js version'));
  assert.ok(result.blockers.some(item => item.name === 'Dependency lockfile'), 'lock validation must not run under an unsupported Node.js version');
  assert.deepEqual(require('../src/app-catalog').map(item => item.id), APPROVED_IDS);
});

test('release preflight treats all ten approved apps as release-ready implementations', () => {
  const root = path.resolve(__dirname, '..');
  const result = runPreflight({ rootDir: root, nodeVersion: '26.14.0', platform: 'linux' });
  const check = result.checks.find(item => item.name === 'All ten approved apps available');
  assert.ok(check, 'preflight must include the integrated ten-app availability check');
  assert.equal(check.passed, true);
  assert.ok(result.checks.some(item => item.name === 'Dependency lockfile' && item.passed), 'the matching lockfile passes under the pinned Node.js runtime');
  assert.match(check.detail, /pages, sheets, slides, notes, database, forms, lists, planner, todo, loop/);
});

const SUITE_RELEASE_FILES = Object.freeze({
  win: Object.freeze([
    'Brightdesk-Office-Suite-1.0.0-x64.exe',
    'Brightdesk-Windows-TERMS_AND_CONDITIONS.txt',
    'Brightdesk-Windows-LICENSE.txt',
    'Brightdesk-Windows-THIRD_PARTY_NOTICES.md'
  ]),
  mac: Object.freeze([
    'Brightdesk-Office-Suite-1.0.0-universal.dmg',
    'Brightdesk-Office-Suite-1.0.0-universal.pkg',
    'Brightdesk-Office-Suite-1.0.0-universal.zip',
    'Brightdesk-macOS-TERMS_AND_CONDITIONS.txt',
    'Brightdesk-macOS-LICENSE.txt',
    'Brightdesk-macOS-THIRD_PARTY_NOTICES.md'
  ]),
  linux: Object.freeze([
    'Brightdesk-Office-Suite-1.0.0-x86_64.AppImage',
    'brightdesk-office-suite-1.0.0-amd64.deb',
    'Brightdesk-Install-Linux.sh',
    'Brightdesk-Linux-TERMS_AND_CONDITIONS.txt',
    'Brightdesk-Linux-LICENSE.txt',
    'Brightdesk-Linux-THIRD_PARTY_NOTICES.md'
  ])
});

test('Suite release artifact verification accepts only the exact versioned filenames on every platform', () => {
  for (const platform of ['win', 'mac', 'linux']) {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'brightdesk-release-'));
    try {
      for (const file of SUITE_RELEASE_FILES[platform]) {
        fs.writeFileSync(path.join(directory, file), 'fixture:' + platform + ':' + file);
      }
      const result = verifyArtifacts({ directory, platform, version: '1.0.0' });
      assert.equal(result.platform, platform);
      assert.equal(result.files.length, SUITE_RELEASE_FILES[platform].length);
      assert.deepEqual(result.files.map(row => path.basename(row.file)).sort(), [...SUITE_RELEASE_FILES[platform]].sort());
      assert.match(fs.readFileSync(result.checksumFile, 'utf8'), /[a-f0-9]{64}/);
    } finally {
      fs.rmSync(directory, { recursive: true, force: true });
    }
  }
});

test('Suite release artifact verification rejects missing or wrongly named package files', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'brightdesk-release-invalid-'));
  try {
    for (const file of SUITE_RELEASE_FILES.mac) {
      fs.writeFileSync(path.join(directory, file), 'fixture:' + file);
    }
    fs.renameSync(
      path.join(directory, 'Brightdesk-Office-Suite-1.0.0-universal.dmg'),
      path.join(directory, 'Brightdesk-Pages-1.0.0-universal.dmg')
    );
    assert.throws(
      () => verifyArtifacts({ directory, platform: 'mac', version: '1.0.0' }),
      /exact expected file name|missing expected mac release artifact/i
    );
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test('Suite release artifact verification rejects a missing package format', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'brightdesk-release-missing-'));
  try {
    for (const file of SUITE_RELEASE_FILES.mac.filter(name => !name.endsWith('.pkg'))) {
      fs.writeFileSync(path.join(directory, file), 'fixture:' + file);
    }
    assert.throws(
      () => verifyArtifacts({ directory, platform: 'mac', version: '1.0.0' }),
      /missing expected mac release artifact/i
    );
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test('release terms are wired into native installers and the first-launch agreement gate', () => {
  const manifest = require('../package.json');
  assert.equal(manifest.build.nsis.license, 'TERMS_AND_CONDITIONS.txt');
  assert.equal(manifest.build.pkg.license, 'TERMS_AND_CONDITIONS.txt');
  assert.ok(manifest.build.mac.target.includes('pkg'));
  assert.ok(manifest.build.mac.target.includes('dmg'));
  assert.ok(manifest.build.files.includes('TERMS_AND_CONDITIONS.txt'));
  for (const file of ['TERMS_AND_CONDITIONS.txt','installer/install-linux.sh','src/terms.html','src/terms.js','src/terms-preload.js']) assert.ok(fs.existsSync(path.resolve(__dirname, '..', file)), `${file} exists`);
  const main = fs.readFileSync(path.resolve(__dirname, '../src/main.js'), 'utf8');
  assert.match(main, /terms:accept/);
  assert.match(main, /termsSha256/);
  assert.match(main, /createAgreementWindow/);
});

test('superseded Node.js 24.22.3 is rejected by release preflight', () => {
  const root = path.resolve(__dirname, '..');
  const result = runPreflight({ rootDir: root, nodeVersion: '24.22.3', platform: 'linux' });
  assert.equal(result.ready, false);
  assert.ok(result.blockers.some(item => item.name === 'Node.js version' && /26\.14\.0/.test(item.detail)));
});

test('lockfile verifier rejects a missing or mismatched lockfile', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'brightdesk-lock-'));
  try {
    fs.mkdirSync(path.join(directory, 'scripts'));
    fs.writeFileSync(path.join(directory, 'package.json'), JSON.stringify({ name: 'brightdesk-suite', version: '0.1.0', dependencies: { alpha: '1.0.0' } }));
    const { verifyLockfile } = require('../scripts/verify-lockfile');
    assert.throws(() => verifyLockfile(directory), /package-lock.json is missing/);
    fs.writeFileSync(path.join(directory, 'package-lock.json'), JSON.stringify({ lockfileVersion: 3, packages: { '': { name: 'brightdesk-suite', version: '0.1.0', dependencies: { alpha: '2.0.0' } }, 'node_modules/alpha': { version: '2.0.0' } } }));
    assert.throws(() => verifyLockfile(directory), /dependencies do not match/);
    fs.writeFileSync(path.join(directory, 'package-lock.json'), JSON.stringify({ lockfileVersion: 3, packages: { '': { name: 'brightdesk-suite', version: '0.1.0', dependencies: { alpha: '1.0.0' } }, 'node_modules/alpha': { version: '1.0.0' } } }));
    assert.deepEqual(verifyLockfile(directory), { name: 'brightdesk-suite', version: '0.1.0', lockfileVersion: 3, dependencyCount: 1 });
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});


test('Suite artifact verification ignores nested standalone product packages', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'brightdesk-suite-artifacts-'));
  const productDirectory = path.join(directory, 'apps', 'pages');
  fs.mkdirSync(productDirectory, { recursive: true });
  try {
    for (const extension of ['dmg', 'pkg', 'zip']) {
      fs.writeFileSync(path.join(productDirectory, 'Brightdesk-Pages-1.0.0.' + extension), 'standalone-product');
    }
    for (const file of [
      'Brightdesk-macOS-TERMS_AND_CONDITIONS.txt',
      'Brightdesk-macOS-LICENSE.txt',
      'Brightdesk-macOS-THIRD_PARTY_NOTICES.md'
    ]) {
      fs.writeFileSync(path.join(directory, file), 'release-document');
    }

    assert.throws(
      () => verifyArtifacts({ directory, platform: 'mac' }),
      /Missing expected mac release artifact/
    );

    for (const extension of ['dmg', 'pkg', 'zip']) {
      fs.writeFileSync(path.join(directory, 'Brightdesk-Office-Suite-1.0.0-universal.' + extension), 'suite-installer');
    }
    const verified = verifyArtifacts({ directory, platform: 'mac', version: '1.0.0' });
    assert.equal(verified.files.length, 6);
    assert.ok(verified.files.every(file => !file.file.startsWith('apps/')));
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});


test('Linux DEB builds use the Brightdesk package maintainer without inventing an email address', () => {
  const manifest = require('../package.json');
  const appConfig = fs.readFileSync(path.resolve(__dirname, '../electron-builder.app.config.js'), 'utf8');
  assert.equal(manifest.author, 'Brightdesk');
  assert.equal(manifest.build.linux.maintainer, 'Brightdesk');
  assert.match(appConfig, /maintainer: 'Brightdesk'/);
});
