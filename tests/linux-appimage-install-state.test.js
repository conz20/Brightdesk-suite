'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const {
  detectLinuxInstallations,
  parseLinuxDesktopEntry
} = require('../src/product-install-state');

function missingPackageQuery() {
  return (file, args, options, callback) => {
    const error = new Error('no packages found matching');
    error.code = 1;
    error.stderr = 'no packages found matching';
    callback(error, '', error.stderr);
  };
}

test('desktop entry parser reads the Brightdesk application identity and quoted AppImage executable', () => {
  const parsed = parseLinuxDesktopEntry([
    '[Desktop Entry]',
    'Type=Application',
    'Name=Brightdesk Pages',
    'Exec="/home/tester/Applications/Brightdesk Pages.AppImage" %U',
    'Terminal=false',
    ''
  ].join('\n'));

  assert.deepEqual(parsed, {
    type: 'Application',
    name: 'Brightdesk Pages',
    execPath: '/home/tester/Applications/Brightdesk Pages.AppImage',
    version: null
  });
});

test('Linux detection confirms AppImage only from a matching desktop entry and executable file', async () => {
  const homeDir = '/home/tester';
  const applicationsDir = path.join(homeDir, '.local', 'share', 'applications');
  const desktopPath = path.join(applicationsDir, 'org.brightdesk.pages.desktop');
  const imagePath = path.join(homeDir, 'Applications', 'Brightdesk Pages.AppImage');
  const fileSystem = {
    lstat: async filePath => {
      if (filePath === desktopPath) {
        return { isFile: () => true, isSymbolicLink: () => false, size: 256 };
      }
      if (filePath === imagePath) {
        return { isFile: () => true, isSymbolicLink: () => false, size: 1024, mode: 0o100755 };
      }
      const error = new Error('not found');
      error.code = 'ENOENT';
      throw error;
    },
    readFile: async filePath => {
      if (filePath === desktopPath) {
        return [
          '[Desktop Entry]',
          'Type=Application',
          'Name=Brightdesk Pages',
          'Exec="/home/tester/Applications/Brightdesk Pages.AppImage" %U',
          'Terminal=false',
          ''
        ].join('\n');
      }
      throw new Error('unexpected file read');
    }
  };

  const result = await detectLinuxInstallations({
    architecture: 'x64',
    homeDir,
    fileSystem,
    env: {},
    verifyAppImage: async ({ applicationId, filePath: candidate }) => applicationId === 'pages' && candidate === imagePath,
    execFile: missingPackageQuery()
  });
  const pages = result.find(item => item.applicationId === 'pages');
  assert.equal(pages.installed, true);
  assert.equal(pages.source, 'linux-appimage-desktop-entry');
  assert.equal(pages.installLocation, imagePath);
  assert.equal(pages.version, null);

  const sheets = result.find(item => item.applicationId === 'sheets');
  assert.equal(sheets.installed, null);
});

test('Linux AppImage remains unknown when its bytes do not match the accepted signed release', async () => {
  const homeDir = '/home/tester';
  const desktopPath = path.join(homeDir, '.local', 'share', 'applications', 'org.brightdesk.pages.desktop');
  const imagePath = path.join(homeDir, 'Applications', 'Brightdesk Pages.AppImage');
  const fileSystem = {
    lstat: async filePath => {
      if (filePath === desktopPath) return { isFile: () => true, isSymbolicLink: () => false, size: 256 };
      if (filePath === imagePath) return { isFile: () => true, isSymbolicLink: () => false, size: 1024, mode: 0o100755 };
      const error = new Error('not found'); error.code = 'ENOENT'; throw error;
    },
    readFile: async () => [
      '[Desktop Entry]',
      'Type=Application',
      'Name=Brightdesk Pages',
      'Exec="/home/tester/Applications/Brightdesk Pages.AppImage" %U'
    ].join('\n')
  };
  const result = await detectLinuxInstallations({
    architecture: 'x64',
    homeDir,
    fileSystem,
    env: {},
    verifyAppImage: async () => false,
    execFile: missingPackageQuery()
  });
  const pages = result.find(item => item.applicationId === 'pages');
  assert.equal(pages.installed, null);
  assert.equal(pages.reason, 'appimage-does-not-match-signed-release');
});

test('Linux detection does not trust desktop entries that point to missing, symlinked or non-executable files', async () => {
  const homeDir = '/home/tester';
  const desktopPath = path.join(homeDir, '.local', 'share', 'applications', 'org.brightdesk.pages.desktop');
  const imagePath = path.join(homeDir, 'Applications', 'Brightdesk Pages.AppImage');

  for (const imageStat of [
    null,
    { isFile: () => true, isSymbolicLink: () => true, size: 1024, mode: 0o100755 },
    { isFile: () => true, isSymbolicLink: () => false, size: 1024, mode: 0o100644 }
  ]) {
    const fileSystem = {
      lstat: async filePath => {
        if (filePath === desktopPath) {
          return { isFile: () => true, isSymbolicLink: () => false, size: 256 };
        }
        if (filePath === imagePath && imageStat) return imageStat;
        const error = new Error('not found');
        error.code = 'ENOENT';
        throw error;
      },
      readFile: async () => [
        '[Desktop Entry]',
        'Type=Application',
        'Name=Brightdesk Pages',
        'Exec="/home/tester/Applications/Brightdesk Pages.AppImage" %U'
      ].join('\n')
    };

    const result = await detectLinuxInstallations({
      architecture: 'x64',
      homeDir,
      fileSystem,
      env: {},
      verifyAppImage: async () => true,
      execFile: missingPackageQuery()
    });
    const pages = result.find(item => item.applicationId === 'pages');
    assert.equal(pages.installed, null);
  }
});
