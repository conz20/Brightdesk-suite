'use strict';

const STABLE_VERSION = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

function isStableVersion(value) {
  return typeof value === 'string' && STABLE_VERSION.test(value);
}

function getProductOperationInstallConfirmation(job, installation) {
  if (!job
    || job.state !== 'completed'
    || job.result?.verified !== true) {
    return 'not-applicable';
  }

  if (installation?.installed !== true) {
    return installation?.installed === false ? 'not-installed' : 'unknown';
  }

  const expectedInstallationSource = {
    nsis: 'windows-uninstall-registry',
    pkg: 'macos-app-bundle',
    deb: 'dpkg-deb-package',
    appimage: 'linux-appimage-desktop-entry'
  }[job.result.format];
  if (expectedInstallationSource
    && installation.source !== expectedInstallationSource) {
    return 'different-installation-type';
  }
  if (!isStableVersion(job.result.version)) return 'package-version-unknown';
  if (!isStableVersion(installation.version)) return 'installed-version-unknown';
  return installation.version === job.result.version ? 'confirmed' : 'different-version';
}

module.exports = { getProductOperationInstallConfirmation, isStableVersion };
