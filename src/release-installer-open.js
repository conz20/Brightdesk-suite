'use strict';

const { downloadVerifiedInstaller } = require('./release-installer-download');

async function openVerifiedInstaller({
  installer,
  destinationDirectory,
  fetchImpl,
  confirmOpen,
  openPath
} = {}) {
  if (typeof confirmOpen !== 'function') {
    throw new TypeError('A customer confirmation callback is required before opening an installer.');
  }
  if (typeof openPath !== 'function') {
    throw new TypeError('An operating-system installer opener is required.');
  }

  // This either performs a new signed-size/hash-verified download or independently
  // rechecks an existing saved installer against the same signed metadata.
  const downloaded = await downloadVerifiedInstaller({
    installer,
    destinationDirectory,
    fetchImpl
  });

  const approved = await confirmOpen(Object.freeze({
    applicationId: downloaded.applicationId,
    version: downloaded.version,
    filename: downloaded.filename,
    sizeBytes: downloaded.sizeBytes,
    sha256: downloaded.sha256,
    format: downloaded.format,
    filePath: downloaded.filePath
  }));

  if (approved !== true) {
    return Object.freeze({
      ok: true,
      downloaded: true,
      verified: true,
      opened: false,
      cancelled: true,
      installationConfirmed: false,
      filename: downloaded.filename,
      version: downloaded.version,
      format: downloaded.format,
      filePath: downloaded.filePath
    });
  }

  const openError = await openPath(downloaded.filePath);
  if (typeof openError === 'string' && openError.length > 0) {
    throw new Error('The verified installer could not be opened: ' + openError);
  }

  return Object.freeze({
    ok: true,
    downloaded: true,
    verified: true,
    opened: true,
    cancelled: false,
    installationConfirmed: false,
    filename: downloaded.filename,
    version: downloaded.version,
    format: downloaded.format,
    filePath: downloaded.filePath
  });
}

module.exports = { openVerifiedInstaller };
