'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { EventEmitter } = require('node:events');
const { executeProductUninstallPlan } = require('../src/product-uninstall-executor');

function fakeChild(code = 0) {
  const child = new EventEmitter();
  child.unref = () => {};
  queueMicrotask(() => child.emit('close', code, null));
  return child;
}

async function tempDirectory(t) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'brightdesk-uninstall-'));
  t.after(() => fs.rm(directory, { recursive: true, force: true }));
  return directory;
}

test('Windows uninstall uses only the exact registered uninstaller with no shell', async () => {
  const calls = [];
  const plan = {
    applicationId: 'pages',
    action: 'run-windows-uninstaller',
    uninstallerPath: 'C:\\Program Files\\Brightdesk Pages\\Uninstall Brightdesk Pages.exe',
    installLocation: 'C:\\Program Files\\Brightdesk Pages',
    removesUserData: false
  };
  let uninstallFinished = false;
  const fileSystem = {
    lstat: async filePath => {
      if (uninstallFinished && path.win32.basename(filePath).toLowerCase() === 'brightdesk pages.exe') {
        const error = new Error('application executable removed');
        error.code = 'ENOENT';
        throw error;
      }
      return {
        isSymbolicLink: () => false,
        isFile: () => filePath.toLowerCase().endsWith('.exe'),
        isDirectory: () => filePath.toLowerCase().endsWith('brightdesk pages')
      };
    }
  };
  const result = await executeProductUninstallPlan(plan, {
    fileSystem,
    spawnProcess: (executable, args, options) => {
      calls.push({ executable, args, options });
      uninstallFinished = true;
      return fakeChild(0);
    }
  });
  assert.equal(result.ok, true);
  assert.equal(result.registeredPathRemoved, true);
  assert.equal(result.userDataPreserved, true);
  assert.deepEqual(calls, [{
    executable: plan.uninstallerPath,
    args: [],
    options: { shell: false, windowsHide: false, stdio: 'ignore' }
  }]);
});

test('Windows uninstall refuses a symbolic-link installation directory', async () => {
  const plan = {
    applicationId: 'pages',
    action: 'run-windows-uninstaller',
    uninstallerPath: 'C:\\Program Files\\Brightdesk Pages\\Uninstall Brightdesk Pages.exe',
    installLocation: 'C:\\Program Files\\Brightdesk Pages',
    removesUserData: false
  };
  const fileSystem = {
    lstat: async filePath => ({
      isSymbolicLink: () => filePath.toLowerCase().endsWith('brightdesk pages'),
      isFile: () => filePath.toLowerCase().endsWith('.exe'),
      isDirectory: () => filePath.toLowerCase().endsWith('brightdesk pages')
    })
  };
  let spawned = false;
  await assert.rejects(executeProductUninstallPlan(plan, {
    fileSystem,
    spawnProcess: () => { spawned = true; return fakeChild(0); }
  }), /symbolic link/i);
  assert.equal(spawned, false);
});

test('macOS uninstall verifies the bundle identifier and moves only the app bundle to Trash', async t => {
  const directory = await tempDirectory(t);
  const bundle = path.join(directory, 'Brightdesk Pages.app');
  const info = path.join(bundle, 'Contents', 'Info.plist');
  await fs.mkdir(path.dirname(info), { recursive: true });
  await fs.writeFile(info, '<plist/>');
  const trashed = [];
  const result = await executeProductUninstallPlan({
    applicationId: 'pages',
    action: 'move-macos-app-bundle-to-trash',
    installLocation: bundle,
    bundleId: 'org.brightdesk.pages',
    removesUserData: false
  }, {
    fileSystem: fs,
    execFile: (_command, _args, _options, callback) => callback(null, 'org.brightdesk.pages\n', ''),
    trashItem: async filePath => {
      trashed.push(filePath);
      await fs.rm(filePath, { recursive: true, force: true });
    }
  });
  assert.equal(result.ok, true);
  assert.equal(result.registeredPathRemoved, true);
  assert.deepEqual(trashed, [bundle]);
  await assert.rejects(fs.lstat(bundle), { code: 'ENOENT' });
});

test('Linux DEB uninstall calls pkexec and dpkg with a fixed non-shell argument list', async () => {
  const calls = [];
  const result = await executeProductUninstallPlan({
    applicationId: 'pages',
    action: 'remove-linux-deb-package',
    packageName: 'brightdesk-pages',
    removesUserData: false
  }, {
    spawnProcess: (executable, args, options) => {
      calls.push({ executable, args, options });
      return fakeChild(0);
    }
  });
  assert.equal(result.ok, true);
  assert.deepEqual(calls, [{
    executable: '/usr/bin/pkexec',
    args: ['/usr/bin/dpkg', '--remove', '--', 'brightdesk-pages'],
    options: { shell: false, windowsHide: true, stdio: 'ignore' }
  }]);
});

test('Linux AppImage uninstall verifies and trashes the user-owned image plus its desktop entry', async t => {
  const directory = await tempDirectory(t);
  const image = path.join(directory, 'Brightdesk-Pages.AppImage');
  const desktopDirectory = path.join(directory, '.local', 'share', 'applications');
  const desktop = path.join(desktopDirectory, 'org.brightdesk.pages.desktop');
  await fs.mkdir(desktopDirectory, { recursive: true });
  await fs.writeFile(image, 'signed appimage');
  await fs.writeFile(desktop, [
    '[Desktop Entry]',
    'Type=Application',
    'Name=Brightdesk Pages',
    'Exec="' + image + '" %U',
    ''
  ].join('\n'));
  const trashed = [];
  const result = await executeProductUninstallPlan({
    applicationId: 'pages',
    action: 'move-linux-appimage-to-trash',
    installLocation: image,
    desktopFile: desktop,
    removesUserData: false
  }, {
    fileSystem: fs,
    verifyAppImage: async () => ({ verified: true, version: '0.1.0' }),
    trashItem: async filePath => { trashed.push(filePath); await fs.unlink(filePath); }
  });

  assert.equal(result.ok, true);
  assert.ok(trashed.includes(image));
  assert.equal(await fs.stat(image).then(() => false, () => true), true);
  assert.equal(await fs.stat(desktop).then(() => false, () => true), true);
  assert.equal(result.registeredPathRemoved, true);
  assert.equal(result.userDataPreserved, true);
});

test('does not restore a broken AppImage menu when hidden desktop cleanup fails after Trash succeeds', async t => {
  const directory = await tempDirectory(t);
  const image = path.join(directory, 'Brightdesk-Pages.AppImage');
  const desktopDirectory = path.join(directory, '.local', 'share', 'applications');
  const desktop = path.join(desktopDirectory, 'org.brightdesk.pages.desktop');
  await fs.mkdir(desktopDirectory, { recursive: true });
  await fs.writeFile(image, 'signed appimage');
  await fs.writeFile(desktop, [
    '[Desktop Entry]',
    'Type=Application',
    'Name=Brightdesk Pages',
    'Exec="' + image + '" %U',
    ''
  ].join('\n'));

  const fileSystem = {
    lstat: filePath => fs.lstat(filePath),
    open: (filePath, flags) => fs.open(filePath, flags),
    rename: (source, destination) => fs.rename(source, destination),
    unlink: async filePath => {
      if (path.basename(filePath).includes('.brightdesk-uninstall-')) {
        const error = new Error('cleanup denied');
        error.code = 'EACCES';
        throw error;
      }
      return fs.unlink(filePath);
    }
  };
  const trashed = [];
  const result = await executeProductUninstallPlan({
    applicationId: 'pages',
    action: 'move-linux-appimage-to-trash',
    installLocation: image,
    desktopFile: desktop,
    removesUserData: false
  }, {
    fileSystem,
    verifyAppImage: async () => ({ verified: true, version: '0.2.0' }),
    trashItem: async filePath => {
      trashed.push(filePath);
      if (path.basename(filePath).includes('.brightdesk-uninstall-')) {
        const error = new Error('Trash cleanup denied');
        error.code = 'EACCES';
        throw error;
      }
      await fs.unlink(filePath);
    }
  });

  assert.equal(result.registeredPathRemoved, true);
  assert.equal(result.desktopEntryCleanupPending, true);
  await assert.rejects(fs.lstat(image), { code: 'ENOENT' });
  await assert.rejects(fs.lstat(desktop), { code: 'ENOENT' });
  const remaining = await fs.readdir(desktopDirectory);
  assert.equal(remaining.length, 1);
  assert.match(remaining[0], /\.brightdesk-uninstall-/);
  assert.equal(trashed.length, 2);
});

test('rejects symbolic-link targets and refuses commands that fail', async t => {
  const directory = await tempDirectory(t);
  const target = path.join(directory, 'real.exe');
  const link = path.join(directory, 'linked.exe');
  await fs.writeFile(target, 'app');
  await fs.symlink(target, link);

  await assert.rejects(executeProductUninstallPlan({
    applicationId: 'pages',
    action: 'run-windows-uninstaller',
    uninstallerPath: link,
    installLocation: directory,
    removesUserData: false
  }, { fileSystem: fs, spawnProcess: () => fakeChild(1) }), /symbolic link/i);

  await assert.rejects(executeProductUninstallPlan({
    applicationId: 'pages',
    action: 'remove-linux-deb-package',
    packageName: 'brightdesk-pages',
    removesUserData: false
  }, { spawnProcess: () => fakeChild(1) }), /exit code 1/i);
});


test('Linux AppImage uninstall refuses a desktop entry that points to a different file', async t => {
  const directory = await tempDirectory(t);
  const image = path.join(directory, 'Brightdesk-Pages.AppImage');
  const differentImage = path.join(directory, 'Different-App.AppImage');
  const desktopDirectory = path.join(directory, '.local', 'share', 'applications');
  const desktop = path.join(desktopDirectory, 'org.brightdesk.pages.desktop');
  await fs.mkdir(desktopDirectory, { recursive: true });
  await fs.writeFile(image, 'signed appimage');
  await fs.writeFile(differentImage, 'a different application');
  await fs.writeFile(desktop, [
    '[Desktop Entry]',
    'Type=Application',
    'Name=Brightdesk Pages',
    'Exec="' + differentImage + '" %U',
    ''
  ].join('\n'));
  const trashed = [];

  await assert.rejects(executeProductUninstallPlan({
    applicationId: 'pages',
    action: 'move-linux-appimage-to-trash',
    installLocation: image,
    desktopFile: desktop,
    removesUserData: false
  }, {
    fileSystem: fs,
    verifyAppImage: async () => ({ verified: true, version: '0.2.0' }),
    trashItem: async filePath => {
      trashed.push(filePath);
      await fs.unlink(filePath);
    }
  }), /desktop entry.*does not point to the registered AppImage/i);

  assert.deepEqual(trashed, []);
  assert.equal(await fs.readFile(image, 'utf8'), 'signed appimage');
  assert.equal((await fs.readFile(desktop, 'utf8')).includes(differentImage), true);
});
