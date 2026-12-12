'use strict';

const fs = require('node:fs/promises');
const fsNative = require('node:fs');
const { PRODUCT_MANIFEST } = require('./product-launcher');
const { parseLinuxDesktopEntry } = require('./product-install-state');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawn: defaultSpawn, execFile: defaultExecFile } = require('node:child_process');

function runProcess(spawnProcess, executable, args, options = {}) {
  return new Promise((resolve, reject) => {
    let child;
    try {
      child = spawnProcess(executable, args, {
        shell: false,
        windowsHide: true,
        stdio: 'ignore',
        ...options
      });
    } catch (error) {
      reject(error);
      return;
    }
    child.once('error', reject);
    child.once('close', (code, signal) => {
      if (code === 0) resolve({ code, signal });
      else reject(new Error('The operating-system uninstall command failed'
        + (code === null ? ' (' + (signal || 'terminated') + ').' : ' with exit code ' + code + '.')));
    });
  });
}

function runFileQuery(execFile, executable, args) {
  return new Promise((resolve, reject) => {
    execFile(executable, args, {
      encoding: 'utf8',
      windowsHide: true,
      shell: false,
      timeout: 10000,
      maxBuffer: 256 * 1024
    }, (error, stdout) => {
      if (error) reject(error);
      else resolve(String(stdout || '').trim());
    });
  });
}

async function assertRegularEntry(fileSystem, filePath, kind, pathApi = path) {
  if (typeof filePath !== 'string' || !pathApi.isAbsolute(filePath)) {
    throw new TypeError('The registered Brightdesk ' + kind + ' path is invalid.');
  }
  const info = await fileSystem.lstat(filePath);
  if (info.isSymbolicLink() || (kind === 'bundle' || kind === 'install folder' ? !info.isDirectory() : !info.isFile())) {
    throw new Error('The registered Brightdesk ' + kind + ' is not a regular entry or is a symbolic link.');
  }
  return info;
}

async function readRegularTextNoFollow(fileSystem, filePath) {
  const before = await assertRegularEntry(fileSystem, filePath, 'desktop registration');
  if (!Number.isSafeInteger(before.size) || before.size <= 0 || before.size > 64 * 1024) {
    throw new Error('The registered Brightdesk desktop entry exceeds its safe read limit.');
  }
  let handle;
  try {
    const flags = fsNative.constants.O_RDONLY | (fsNative.constants.O_NOFOLLOW || 0);
    handle = await fileSystem.open(filePath, flags);
    const opened = await handle.stat();
    if (!opened.isFile()
      || opened.dev !== before.dev
      || opened.ino !== before.ino
      || opened.size !== before.size
      || opened.mtimeMs !== before.mtimeMs
      || opened.ctimeMs !== before.ctimeMs) {
      throw new Error('The registered Brightdesk desktop entry changed while being checked.');
    }
    const contents = await handle.readFile({ encoding: 'utf8' });
    const after = await handle.stat();
    if (after.dev !== opened.dev
      || after.ino !== opened.ino
      || after.size !== opened.size
      || after.mtimeMs !== opened.mtimeMs
      || after.ctimeMs !== opened.ctimeMs) {
      throw new Error('The registered Brightdesk desktop entry changed while being read.');
    }
    return contents;
  } finally {
    if (handle) {
      try { await handle.close(); } catch {}
    }
  }
}

async function assertPathIsAbsent(fileSystem, filePath, description) {
  try {
    await fileSystem.lstat(filePath);
  } catch (error) {
    if (error.code === 'ENOENT') return;
    throw error;
  }
  throw new Error('The registered Brightdesk ' + description + ' remains at its original path after removal.');
}

async function executeProductUninstallPlan(plan, {
  spawnProcess = defaultSpawn,
  execFile = defaultExecFile,
  trashItem,
  fileSystem = fs,
  verifyAppImage
} = {}) {
  if (!plan || typeof plan !== 'object' || !plan.applicationId || !plan.action) {
    throw new TypeError('A verified Brightdesk uninstall plan is required.');
  }
  if (plan.removesUserData !== false) {
    throw new Error('Brightdesk uninstall plans must preserve user documents and settings.');
  }

  if (plan.action === 'run-windows-uninstaller') {
    await assertRegularEntry(fileSystem, plan.uninstallerPath, 'uninstaller', path.win32);
    await assertRegularEntry(fileSystem, plan.installLocation, 'install folder', path.win32);
    const winPath = path.win32;
    if (winPath.dirname(winPath.resolve(plan.uninstallerPath)).toLowerCase()
      !== winPath.resolve(plan.installLocation).toLowerCase()) {
      throw new Error('The registered Windows uninstaller is outside the Brightdesk product folder.');
    }
    const product = PRODUCT_MANIFEST[plan.applicationId];
    if (!product) throw new Error('Unsupported Brightdesk product uninstall request.');
    const applicationExecutable = winPath.join(plan.installLocation, 'Brightdesk ' + product.name + '.exe');
    await runProcess(spawnProcess, plan.uninstallerPath, [], { windowsHide: false });
    await assertPathIsAbsent(fileSystem, applicationExecutable, 'application executable');
    return Object.freeze({
      ok: true,
      applicationId: plan.applicationId,
      platform: 'win32',
      action: plan.action,
      installationConfirmed: false,
      requiresNativeRefresh: true,
      registeredPathRemoved: true,
      userDataPreserved: true
    });
  }

  if (plan.action === 'move-macos-app-bundle-to-trash') {
    if (typeof trashItem !== 'function') throw new TypeError('The operating-system Trash service is unavailable.');
    await assertRegularEntry(fileSystem, plan.installLocation, 'bundle');
    const infoPath = path.join(plan.installLocation, 'Contents', 'Info.plist');
    await assertRegularEntry(fileSystem, infoPath, 'bundle metadata');
    const bundleId = await runFileQuery(execFile, '/usr/bin/plutil', [
      '-extract', 'CFBundleIdentifier', 'raw', '-o', '-', infoPath
    ]);
    if (bundleId !== plan.bundleId) {
      throw new Error('The macOS application bundle identifier does not match this Brightdesk product.');
    }
    await trashItem(plan.installLocation);
    await assertPathIsAbsent(fileSystem, plan.installLocation, 'application bundle');
    return Object.freeze({
      ok: true,
      applicationId: plan.applicationId,
      platform: 'darwin',
      action: plan.action,
      installationConfirmed: false,
      requiresNativeRefresh: true,
      registeredPathRemoved: true,
      userDataPreserved: true
    });
  }

  if (plan.action === 'remove-linux-deb-package') {
    if (!/^brightdesk-(pages|sheets|slides|notes|database|forms|lists|planner|todo|loop)$/.test(plan.packageName)) {
      throw new Error('The Linux package name is not an approved Brightdesk product.');
    }
    await runProcess(spawnProcess, '/usr/bin/pkexec', [
      '/usr/bin/dpkg',
      '--remove',
      '--',
      plan.packageName
    ]);
    return Object.freeze({
      ok: true,
      applicationId: plan.applicationId,
      platform: 'linux',
      action: plan.action,
      installationConfirmed: false,
      requiresNativeRefresh: true,
      userDataPreserved: true
    });
  }

  if (plan.action === 'move-linux-appimage-to-trash') {
    if (typeof trashItem !== 'function') throw new TypeError('The operating-system Trash service is unavailable.');
    await assertRegularEntry(fileSystem, plan.installLocation, 'AppImage');
    const desktopContents = await readRegularTextNoFollow(fileSystem, plan.desktopFile);
    const desktop = parseLinuxDesktopEntry(desktopContents);
    const product = PRODUCT_MANIFEST[plan.applicationId];
    if (!product
      || desktop.type !== 'Application'
      || desktop.name !== 'Brightdesk ' + product.name
      || typeof desktop.execPath !== 'string'
      || path.posix.resolve(desktop.execPath) !== path.posix.resolve(plan.installLocation)) {
      throw new Error('The Brightdesk desktop entry does not point to the registered AppImage.');
    }
    const verification = typeof verifyAppImage === 'function'
      ? await verifyAppImage({ applicationId: plan.applicationId, filePath: plan.installLocation })
      : false;
    if (!(verification === true || verification?.verified === true)) {
      throw new Error('Brightdesk could not re-verify the signed portable AppImage before uninstall.');
    }

    const posix = path.posix;
    const temporaryDesktopPath = posix.join(
      posix.dirname(plan.desktopFile),
      '.' + posix.basename(plan.desktopFile) + '.brightdesk-uninstall-' + crypto.randomUUID()
    );
    await fileSystem.rename(plan.desktopFile, temporaryDesktopPath);
    let appImageRemoved = false;
    let desktopEntryCleanupPending = false;
    try {
      const movedDesktopContents = await readRegularTextNoFollow(fileSystem, temporaryDesktopPath);
      if (movedDesktopContents !== desktopContents) {
        throw new Error('The Brightdesk desktop entry changed before uninstall could remove it.');
      }
      await trashItem(plan.installLocation);
      await assertPathIsAbsent(fileSystem, plan.installLocation, 'AppImage');
      appImageRemoved = true;

      try {
        await fileSystem.unlink(temporaryDesktopPath);
        await assertPathIsAbsent(fileSystem, temporaryDesktopPath, 'temporary desktop registration');
      } catch (cleanupError) {
        // The AppImage is already gone. Never restore a desktop entry that points
        // to the removed image; keep any leftover entry hidden and report cleanup.
        desktopEntryCleanupPending = true;
        try {
          await trashItem(temporaryDesktopPath);
          await assertPathIsAbsent(fileSystem, temporaryDesktopPath, 'temporary desktop registration');
          desktopEntryCleanupPending = false;
        } catch {
          // The uniquely named temporary entry remains hidden from desktop menus.
        }
      }
    } catch (error) {
      if (!appImageRemoved) {
        try {
          await fileSystem.lstat(temporaryDesktopPath);
          await fileSystem.rename(temporaryDesktopPath, plan.desktopFile);
        } catch {}
        throw error;
      }
      desktopEntryCleanupPending = true;
    }
    return Object.freeze({
      ok: true,
      applicationId: plan.applicationId,
      platform: 'linux',
      action: plan.action,
      installationConfirmed: false,
      requiresNativeRefresh: true,
      registeredPathRemoved: true,
      desktopEntryCleanupPending,
      userDataPreserved: true
    });
  }

  throw new Error('Unsupported Brightdesk uninstall action.');
}

module.exports = { executeProductUninstallPlan, runProcess };
