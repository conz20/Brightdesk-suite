'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const {
  detectProductInstallations,
  parseWindowsUninstallRegistry,
  parseDpkgPackageStatus
} = require('../src/product-install-state');

const WINDOWS_REGISTRY = [
  'HKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\BrightdeskPages',
  '    DisplayName    REG_SZ    Brightdesk Pages',
  '    DisplayVersion REG_SZ    0.2.0',
  '    Publisher      REG_SZ    Brightdesk',
  '    InstallLocation REG_SZ   C:\\\\Users\\\\Conz\\\\AppData\\\\Local\\\\Programs\\\\Brightdesk Pages',
  '    UninstallString REG_SZ   "C:\\\\Users\\\\Conz\\\\AppData\\\\Local\\\\Programs\\\\Brightdesk Pages\\\\Uninstall Brightdesk Pages.exe"',
  'HKEY_LOCAL_MACHINE\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Other',
  '    DisplayName    REG_SZ    Not Brightdesk Pages',
  '    DisplayVersion REG_SZ    9.9.9',
  '    Publisher      REG_SZ    Other Vendor',
  '    UninstallString REG_SZ   C:\\\\Other\\\\uninstall.exe'
].join('\r\n');

test('Windows registry parser recognises only exact Brightdesk publisher and product identity', () => {
  const entries = parseWindowsUninstallRegistry(WINDOWS_REGISTRY);
  assert.equal(entries.length, 2);
  assert.equal(entries[0].displayName, 'Brightdesk Pages');
  assert.equal(entries[0].publisher, 'Brightdesk');
  assert.ok(entries[0].installLocation);
  assert.equal(entries[0].displayVersion, '0.2.0');
  assert.match(entries[0].uninstallString, /Uninstall Brightdesk Pages\.exe/);
});

test('Windows registry parser does not treat another publisher or partial name as Brightdesk', () => {
  const entries = parseWindowsUninstallRegistry(WINDOWS_REGISTRY);
  const pages = entries.filter(entry =>
    entry.displayName === 'Brightdesk Pages'
    && entry.publisher === 'Brightdesk'
  );
  assert.equal(pages.length, 1);
});

test('DEB status parser accepts only a fully installed package', () => {
  assert.deepEqual(
    parseDpkgPackageStatus('install ok installed\t0.2.0\n'),
    { installed: true, version: '0.2.0' }
  );
  assert.deepEqual(
    parseDpkgPackageStatus('deinstall ok config-files\t0.2.0\n'),
    { installed: false, version: '0.2.0' }
  );
  assert.deepEqual(
    parseDpkgPackageStatus('half-configured\t0.2.0\n'),
    { installed: null, version: '0.2.0' }
  );
});

test('Windows detection maps registry DisplayName to all ten product IDs without trusting shortcuts', async () => {
  const calls = [];
  const execFile = (file, args, options, callback) => {
    calls.push({ file, args, options });
    callback(null, WINDOWS_REGISTRY, '');
  };
  const result = await detectProductInstallations({
    platform: 'win32',
    architecture: 'x64',
    execFile
  });

  assert.equal(result.length, 10);
  const pages = result.find(item => item.applicationId === 'pages');
  assert.deepEqual(
    { installed: pages.installed, version: pages.version, source: pages.source },
    { installed: true, version: '0.2.0', source: 'windows-uninstall-registry' }
  );
  const sheets = result.find(item => item.applicationId === 'sheets');
  assert.equal(sheets.installed, false);
  assert.equal(sheets.reason, 'no-registration-found');
  assert.equal(pages.uninstallerPath, 'C:\\Users\\Conz\\AppData\\Local\\Programs\\Brightdesk Pages\\Uninstall Brightdesk Pages.exe');
  assert.equal(calls.length, 3);
  assert.ok(calls.every(call => call.file === 'reg.exe'));
});

test('Linux detection checks the package name emitted by each product build', async () => {
  const seen = [];
  const execFile = (file, args, options, callback) => {
    seen.push(args[args.length - 1]);
    if (args[args.length - 1] === 'brightdesk-pages') {
      callback(null, 'install ok installed\t0.2.0\n', '');
    } else {
      const error = new Error('package not installed');
      error.code = 1;
      error.stdout = '';
      error.stderr = 'no packages found matching';
      callback(error, '', error.stderr);
    }
  };

  const noDesktopFiles = {
    lstat: async () => {
      const error = new Error('not found');
      error.code = 'ENOENT';
      throw error;
    },
    readFile: async () => {
      throw new Error('No desktop file should be read.');
    }
  };
  const result = await detectProductInstallations({
    platform: 'linux',
    architecture: 'x64',
    homeDir: '/nonexistent/brightdesk-install-state-test',
    env: {},
    fileSystem: noDesktopFiles,
    verifyAppImage: async () => false,
    execFile
  });
  const pages = result.find(item => item.applicationId === 'pages');
  assert.equal(pages.installed, true);
  assert.equal(pages.version, '0.2.0');
  const sheets = result.find(item => item.applicationId === 'sheets');
  assert.equal(sheets.installed, null);
  assert.equal(sheets.reason, 'no-appimage-desktop-registration');
  assert.ok(seen.includes('brightdesk-pages'));
  assert.ok(seen.includes('brightdesk-to-do'));
  assert.ok(seen.includes('brightdesk-decks'));
  assert.ok(seen.includes('brightdesk-workspace'));
});

test('macOS detection verifies bundle identifiers in standard app locations', async () => {
  const homeDir = '/Users/tester';
  const installedPath = path.join(homeDir, 'Applications', 'Brightdesk Pages.app');
  const seen = [];
  const fileSystem = {
    lstat: async filePath => {
      seen.push(filePath);
      if (filePath === installedPath) return { isDirectory: () => true, isSymbolicLink: () => false };
      if (filePath === path.join(installedPath, 'Contents', 'Info.plist')) {
        return { isFile: () => true, isSymbolicLink: () => false };
      }
      const error = new Error('not found');
      error.code = 'ENOENT';
      throw error;
    }
  };
  const execFile = (file, args, options, callback) => {
    if (args[0] === '-extract' && args[1] === 'CFBundleIdentifier') {
      callback(null, 'org.brightdesk.pages\n', '');
    } else if (args[0] === '-extract' && args[1] === 'CFBundleShortVersionString') {
      callback(null, '0.2.0\n', '');
    } else {
      callback(new Error('unexpected plutil call'), '', '');
    }
  };

  const result = await detectProductInstallations({
    platform: 'darwin',
    architecture: 'arm64',
    homeDir,
    fileSystem,
    execFile
  });
  const pages = result.find(item => item.applicationId === 'pages');
  assert.equal(pages.installed, true);
  assert.equal(pages.version, '0.2.0');
  assert.equal(pages.source, 'macos-app-bundle');
  assert.ok(seen.includes(installedPath));
  assert.ok(seen.includes('/Users/tester/Applications/Brightdesk Pages.app'));
});

test('unsupported platform architectures remain unknown rather than falsely not installed', async () => {
  const result = await detectProductInstallations({
    platform: 'linux',
    architecture: 'arm64',
    execFile: () => { throw new Error('No system command should run.'); }
  });
  assert.equal(result.length, 10);
  assert.ok(result.every(item => item.installed === null));
});


test('Linux records a removed DEB but keeps overall installation unknown without AppImage registration', async () => {
  const execFile = (_file, args, _options, callback) => {
    if (args[args.length - 1] === 'brightdesk-pages') {
      callback(null, 'deinstall ok config-files\t0.2.0\n', '');
    } else {
      const error = new Error('package not installed');
      error.code = 1;
      error.stderr = 'no packages found matching';
      callback(error, '', error.stderr);
    }
  };
  const noDesktopFiles = {
    lstat: async () => {
      const error = new Error('not found');
      error.code = 'ENOENT';
      throw error;
    },
    readFile: async () => { throw new Error('No desktop file should be read.'); }
  };

  const result = await detectProductInstallations({
    platform: 'linux',
    architecture: 'x64',
    homeDir: '/home/example',
    env: {},
    fileSystem: noDesktopFiles,
    verifyAppImage: async () => false,
    execFile
  });
  assert.deepEqual(
    parseDpkgPackageStatus('deinstall ok config-files\t0.2.0\n'),
    { installed: false, version: '0.2.0' }
  );
  const pages = result.find(item => item.applicationId === 'pages');
  assert.equal(pages.installed, null);
  assert.equal(pages.reason, 'no-appimage-desktop-registration');
});
