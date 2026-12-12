'use strict';

const path = require('node:path');
const { PRODUCT_MANIFEST } = require('./product-launcher');

function fail(message) {
  throw new Error(message);
}

function within(parent, candidate, pathApi) {
  const root = pathApi.resolve(parent);
  const target = pathApi.resolve(candidate);
  const relative = pathApi.relative(root, target);
  return relative !== ''
    && relative !== '..'
    && !relative.startsWith('..' + pathApi.sep)
    && !pathApi.isAbsolute(relative);
}

function resolveProductUninstallPlan(applicationId, installation, {
  platform = process.platform,
  homeDir = process.env.HOME || '',
  env = process.env
} = {}) {
  const product = PRODUCT_MANIFEST[applicationId];
  if (!product) fail('Only an approved Brightdesk product can be uninstalled.');
  if (!installation || installation.applicationId !== applicationId || installation.installed !== true) {
    fail('Brightdesk cannot confirm this product is installed on this device.');
  }

  if (platform === 'win32') {
    const winPath = path.win32;
    const expectedUninstaller = 'Uninstall Brightdesk ' + product.name + '.exe';
    const installLocation = installation.installLocation;
    const uninstallerPath = installation.uninstallerPath;
    if (installation.source !== 'windows-uninstall-registry'
      || typeof installLocation !== 'string'
      || !winPath.isAbsolute(installLocation)
      || typeof uninstallerPath !== 'string'
      || !winPath.isAbsolute(uninstallerPath)
      || winPath.basename(uninstallerPath).toLowerCase() !== expectedUninstaller.toLowerCase()
      || winPath.dirname(winPath.resolve(uninstallerPath)).toLowerCase()
        !== winPath.resolve(installLocation).toLowerCase()) {
      fail('Brightdesk cannot verify the registered Windows uninstaller for this product.');
    }
    return Object.freeze({
      applicationId,
      action: 'run-windows-uninstaller',
      uninstallerPath: winPath.resolve(uninstallerPath),
      installLocation: winPath.resolve(installLocation),
      removesUserData: false
    });
  }

  if (platform === 'darwin') {
    const posix = path.posix;
    if (installation.source !== 'macos-app-bundle'
      || typeof installation.installLocation !== 'string'
      || !posix.isAbsolute(installation.installLocation)) {
      fail('Brightdesk cannot verify this macOS application bundle.');
    }
    const bundlePath = posix.resolve(installation.installLocation);
    const expectedName = 'Brightdesk ' + product.name + '.app';
    if (posix.basename(bundlePath) !== expectedName) {
      fail('The registered macOS application path does not match this Brightdesk product.');
    }
    const home = homeDir || env.HOME || '';
    const allowedRoots = ['/Applications', posix.join(home, 'Applications')].filter(Boolean);
    if (!allowedRoots.some(root => within(root, bundlePath, posix))) {
      fail('Brightdesk will only move the registered app bundle from Applications or your user Applications folder to Trash.');
    }
    return Object.freeze({
      applicationId,
      action: 'move-macos-app-bundle-to-trash',
      installLocation: bundlePath,
      bundleId: product.bundleId,
      removesUserData: false
    });
  }

  if (platform === 'linux') {
    if (installation.source === 'dpkg-deb-package') {
      const expectedPackage = 'brightdesk-' + applicationId;
      if (installation.packageName !== expectedPackage) {
        fail('The registered Linux package name does not match this Brightdesk product.');
      }
      return Object.freeze({
        applicationId,
        action: 'remove-linux-deb-package',
        packageName: expectedPackage,
        removesUserData: false
      });
    }

    if (installation.source === 'linux-appimage-desktop-entry') {
      const posix = path.posix;
      const home = homeDir || env.HOME || '';
      const appImagePath = installation.installLocation;
      const desktopPath = installation.desktopFile;
      const dataHome = env.XDG_DATA_HOME || posix.join(home, '.local', 'share');
      const allowedApplications = posix.join(dataHome, 'applications');
      if (typeof appImagePath !== 'string' || !posix.isAbsolute(appImagePath)
        || typeof desktopPath !== 'string' || !posix.isAbsolute(desktopPath)
        || !within(home, appImagePath, posix)
        || !within(allowedApplications, desktopPath, posix)
        || posix.basename(desktopPath) !== product.desktopFile) {
        fail('Brightdesk can only remove a user-owned, registered AppImage and its matching user desktop entry. System-wide registrations are left untouched.');
      }
      return Object.freeze({
        applicationId,
        action: 'move-linux-appimage-to-trash',
        installLocation: posix.resolve(appImagePath),
        desktopFile: posix.resolve(desktopPath),
        removesUserData: false
      });
    }

    fail('Brightdesk can only uninstall a confirmed DEB package or a user-registered portable AppImage.');
  }

  fail('Uninstall is not supported on this operating system.');
}

module.exports = { resolveProductUninstallPlan };
