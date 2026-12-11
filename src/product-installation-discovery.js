'use strict';

const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { PRODUCT_MANIFEST } = require('./product-launcher');

function detectProductInstallation(applicationId, options = {}) {
  const entry = PRODUCT_MANIFEST[applicationId];
  if (!entry) throw new Error('Unsupported Brightdesk product.');

  const platform = options.platform || process.platform;
  const env = options.env || process.env;
  const homeDir = options.homeDir || os.homedir();
  const exists = options.exists || fs.existsSync;

  if (typeof exists !== 'function') {
    throw new TypeError('A product installation existence checker must be a function.');
  }

  let registration = null;
  let candidates = [];

  if (platform === 'darwin') {
    const bundleName = `Brightdesk ${entry.name}.app`;
    candidates = [
      path.posix.join('/Applications', bundleName, 'Contents', 'Info.plist'),
      path.posix.join(homeDir, 'Applications', bundleName, 'Contents', 'Info.plist')
    ];
    registration = 'application-bundle';
  } else if (platform === 'win32') {
    const winPath = path.win32;
    const roaming = env.APPDATA || winPath.join(homeDir, 'AppData', 'Roaming');
    const common = env.ProgramData || env.PROGRAMDATA || 'C:\\ProgramData';
    candidates = [
      winPath.join(roaming, 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Brightdesk', entry.startMenuShortcut),
      winPath.join(common, 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Brightdesk', entry.startMenuShortcut)
    ];
    registration = 'start-menu-shortcut';
  } else if (platform === 'linux') {
    const posixPath = path.posix;
    const dataHome = env.XDG_DATA_HOME || posixPath.join(homeDir, '.local', 'share');
    candidates = [
      posixPath.join(dataHome, 'applications', entry.desktopFile),
      posixPath.join(homeDir, '.local', 'share', 'applications', entry.desktopFile),
      posixPath.join('/usr/local/share/applications', entry.desktopFile),
      posixPath.join('/usr/share/applications', entry.desktopFile)
    ];
    registration = 'desktop-entry';
  } else {
    throw new Error('Unsupported operating system for Brightdesk product discovery.');
  }

  return Object.freeze({
    detected: candidates.some(candidate => exists(candidate)),
    platform,
    registration: candidates.some(candidate => exists(candidate)) ? registration : null
  });
}

function listProductInstallations(options = {}) {
  return Object.freeze(Object.fromEntries(
    Object.keys(PRODUCT_MANIFEST).map(applicationId => [
      applicationId,
      detectProductInstallation(applicationId, options)
    ])
  ));
}

module.exports = {
  detectProductInstallation,
  listProductInstallations
};
