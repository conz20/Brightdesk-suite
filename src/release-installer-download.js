'use strict';

const crypto = require('node:crypto');
const fsNative = require('node:fs');
const fs = require('node:fs/promises');
const path = require('node:path');
const { Readable, Transform } = require('node:stream');
const { pipeline } = require('node:stream/promises');
const {
  compareStableReleaseVersions,
  createReleaseAssetUrl
} = require('./release-manifest-trust');
const { parseVersionParts } = require('./minimum-os-compatibility');

const MAX_INSTALLER_BYTES = 4 * 1024 * 1024 * 1024;
const MAX_REDIRECTS = 2;
const APPROVED_REDIRECT_HOSTS = new Set([
  'release-assets.githubusercontent.com',
  'objects.githubusercontent.com'
]);
const APPROVED_PRODUCTS = Object.freeze({
  pages: 'Brightdesk-Pages',
  sheets: 'Brightdesk-Sheets',
  slides: 'Brightdesk-Decks',
  notes: 'Brightdesk-Notes',
  database: 'Brightdesk-Database',
  forms: 'Brightdesk-Forms',
  lists: 'Brightdesk-Lists',
  planner: 'Brightdesk-Planner',
  todo: 'Brightdesk-To-Do',
  loop: 'Brightdesk-Workspace'
});
const APPROVED_PACKAGE_FORMATS = new Map([
  ['windows-x64', new Map([['nsis', { extension: '.exe' }]])],
  ['macos-universal', new Map([['pkg', { extension: '.pkg' }]])],
  ['linux-x64', new Map([
    ['deb', { extension: '.deb' }],
    ['appimage', { extension: '.AppImage' }]
  ])]
]);

function fail(message) {
  throw new Error(message);
}

function isSafeFilename(value) {
  return typeof value === 'string'
    && value.length > 0
    && value.length <= 180
    && value !== '.'
    && value !== '..'
    && path.basename(value) === value
    && !value.includes('/')
    && !value.includes('\\')
    && ![...value].some(character => character.charCodeAt(0) < 32)
    && !/[<>:"|?*]/.test(value)
    && !/[. ]$/.test(value);
}

function validateVerifiedInstaller(installer) {
  if (!installer || typeof installer !== 'object' || Array.isArray(installer)) {
    throw new TypeError('A verified Brightdesk installer record is required.');
  }
  if (!Object.hasOwn(APPROVED_PRODUCTS, installer.applicationId)
    || installer.repository !== APPROVED_PRODUCTS[installer.applicationId]) {
    throw new TypeError('The installer repository does not match an approved Brightdesk product ID.');
  }
  if (typeof installer.version !== 'string'
    || compareStableReleaseVersions(installer.version, installer.version) !== 0) {
    throw new TypeError('A stable Brightdesk installer version is required.');
  }
  if (!isSafeFilename(installer.file)) {
    throw new TypeError('The signed installer filename is unsafe.');
  }
  if (!Number.isSafeInteger(installer.sizeBytes)
    || installer.sizeBytes <= 0
    || installer.sizeBytes > MAX_INSTALLER_BYTES) {
    throw new RangeError('The signed installer size is outside the supported limit.');
  }
  if (typeof installer.sha256 !== 'string' || !/^[a-f0-9]{64}$/i.test(installer.sha256)) {
    throw new TypeError('A valid signed installer SHA-256 digest is required.');
  }
  if (!parseVersionParts(installer.minimumOsVersion)) {
    throw new TypeError('A valid signed minimum operating-system version is required.');
  }

  const specification = APPROVED_PACKAGE_FORMATS.get(installer.platform)?.get(installer.format);
  if (!specification || !installer.file.toLowerCase().endsWith(specification.extension.toLowerCase())) {
    throw new TypeError('The signed installer format is not approved for this platform.');
  }

  const expectedUrl = createReleaseAssetUrl(installer.version, installer.file);
  if (typeof installer.downloadUrl !== 'string' || installer.downloadUrl !== expectedUrl) {
    throw new Error('The installer URL does not match the official Brightdesk release URL.');
  }
  return Object.freeze({
    applicationId: installer.applicationId,
    repository: installer.repository,
    version: installer.version,
    platform: installer.platform,
    format: installer.format,
    file: installer.file,
    sizeBytes: installer.sizeBytes,
    sha256: installer.sha256.toLowerCase(),
    minimumOsVersion: installer.minimumOsVersion.trim(),
    downloadUrl: expectedUrl
  });
}

async function fetchInstallerResponse(fetchImpl, url, expectedSize, signal) {
  let currentUrl = new URL(url);
  if (currentUrl.protocol !== 'https:' || currentUrl.hostname !== 'github.com'
    || currentUrl.username || currentUrl.password) {
    fail('The installer download must begin at an official Brightdesk GitHub release URL.');
  }

  for (let redirectCount = 0; redirectCount <= MAX_REDIRECTS; redirectCount += 1) {
    const initialHost = redirectCount === 0 && currentUrl.hostname === 'github.com';
    const redirectHost = redirectCount > 0 && APPROVED_REDIRECT_HOSTS.has(currentUrl.hostname);
    if (currentUrl.protocol !== 'https:' || (!initialHost && !redirectHost)
      || currentUrl.username || currentUrl.password) {
      fail('The installer download reached an untrusted installer download redirect.');
    }

    const timeoutSignal = AbortSignal.timeout(30 * 60 * 1000);
    const requestSignal = signal
      ? AbortSignal.any([signal, timeoutSignal])
      : timeoutSignal;
    const response = await fetchImpl(currentUrl.href, {
      method: 'GET',
      redirect: 'manual',
      cache: 'no-store',
      headers: {
        Accept: 'application/octet-stream',
        'User-Agent': 'Brightdesk-Office-Suite'
      },
      signal: requestSignal
    });

    if ([301, 302, 303, 307, 308].includes(response.status)) {
      if (redirectCount === MAX_REDIRECTS) {
        fail('The installer download exceeded the permitted redirect count.');
      }
      const location = response.headers?.get?.('location');
      if (!location) fail('The installer download redirect did not provide a destination.');
      const nextUrl = new URL(location, currentUrl);
      if (nextUrl.protocol !== 'https:' || !APPROVED_REDIRECT_HOSTS.has(nextUrl.hostname)
        || nextUrl.username || nextUrl.password) {
        fail('The installer download reached an untrusted installer download redirect.');
      }
      currentUrl = nextUrl;
      continue;
    }

    if (!response.ok || response.status !== 200) {
      fail('The official Brightdesk installer download failed with HTTP ' + response.status + '.');
    }
    const declaredLength = response.headers?.get?.('content-length');
    if (declaredLength !== null && declaredLength !== undefined) {
      const parsedLength = Number(declaredLength);
      if (!Number.isSafeInteger(parsedLength) || parsedLength !== expectedSize) {
        fail('The installer response byte size does not match the signed manifest.');
      }
    }
    if (!response.body || typeof response.body.getReader !== 'function') {
      fail('The installer response did not provide a readable download stream.');
    }
    return response;
  }

  fail('The installer download could not be completed safely.');
}

async function assertDownloadDirectory(directory) {
  await fs.mkdir(directory, { recursive: true, mode: 0o700 });
  const metadata = await fs.lstat(directory);
  if (metadata.isSymbolicLink() || !metadata.isDirectory()) {
    fail('The verified installer download folder must be a real directory.');
  }
}

async function verifyExistingInstaller(filePath, installer) {
  let before;
  try {
    before = await fs.lstat(filePath);
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }

  if (before.isSymbolicLink() || !before.isFile() || before.size !== installer.sizeBytes) {
    fail('An existing installer file does not match the signed manifest. Brightdesk will not overwrite it.');
  }

  let handle;
  try {
    const flags = fsNative.constants.O_RDONLY | (fsNative.constants.O_NOFOLLOW || 0);
    handle = await fs.open(filePath, flags);
    const opened = await handle.stat();
    if (!opened.isFile()
      || opened.dev !== before.dev
      || opened.ino !== before.ino
      || opened.size !== before.size
      || opened.mtimeMs !== before.mtimeMs
      || opened.ctimeMs !== before.ctimeMs) {
      fail('The existing installer changed while Brightdesk was opening it.');
    }

    const hash = crypto.createHash('sha256');
    let totalBytes = 0;
    for await (const chunk of handle.createReadStream({ autoClose: false })) {
      totalBytes += chunk.length;
      hash.update(chunk);
    }
    const after = await handle.stat();
    if (totalBytes !== installer.sizeBytes
      || after.size !== opened.size
      || after.dev !== opened.dev
      || after.ino !== opened.ino
      || after.mtimeMs !== opened.mtimeMs
      || after.ctimeMs !== opened.ctimeMs) {
      fail('The existing installer changed while Brightdesk was verifying it.');
    }

    const sha256 = hash.digest('hex');
    if (sha256 !== installer.sha256) {
      fail('An existing installer file does not match the signed manifest. Brightdesk will not overwrite it.');
    }
    if (installer.format === 'appimage' && (after.mode & 0o111) === 0) {
      await handle.chmod(0o700);
    }

    return Object.freeze({
      applicationId: installer.applicationId,
      version: installer.version,
      filename: installer.file,
      filePath,
      sizeBytes: installer.sizeBytes,
      sha256,
      format: installer.format,
      verified: true,
      alreadyDownloaded: true
    });
  } finally {
    if (handle) await handle.close();
  }
}

async function downloadVerifiedInstaller({
  installer,
  destinationDirectory,
  fetchImpl = globalThis.fetch,
  signal,
  onProgress
} = {}) {
  const trustedInstaller = validateVerifiedInstaller(installer);
  if (signal?.aborted) throw signal.reason || new Error('The installer download was cancelled.');
  if (onProgress !== undefined && typeof onProgress !== 'function') {
    throw new TypeError('The download progress callback must be a function.');
  }
  if (typeof destinationDirectory !== 'string' || !path.isAbsolute(destinationDirectory)) {
    throw new TypeError('An absolute private Brightdesk download folder is required.');
  }
  if (typeof fetchImpl !== 'function') {
    throw new TypeError('A fetch implementation is required for verified installer downloads.');
  }

  await assertDownloadDirectory(destinationDirectory);
  const destinationPath = path.join(destinationDirectory, trustedInstaller.file);
  const existing = await verifyExistingInstaller(destinationPath, trustedInstaller);
  if (existing) return existing;

  const temporaryPath = path.join(
    destinationDirectory,
    '.' + trustedInstaller.file + '.' + crypto.randomUUID() + '.part'
  );
  const openFlags = fsNative.constants.O_WRONLY
    | fsNative.constants.O_CREAT
    | fsNative.constants.O_EXCL
    | (fsNative.constants.O_NOFOLLOW || 0);
  let handle;
  let temporaryCreated = false;
  let totalBytes = 0;
  const hash = crypto.createHash('sha256');

  try {
    const response = await fetchInstallerResponse(
      fetchImpl,
      trustedInstaller.downloadUrl,
      trustedInstaller.sizeBytes,
      signal
    );
    handle = await fs.open(temporaryPath, openFlags, 0o600);
    temporaryCreated = true;

    const verifyChunk = new Transform({
      transform(chunk, encoding, callback) {
        const bytes = Buffer.from(chunk);
        totalBytes += bytes.length;
        if (totalBytes > trustedInstaller.sizeBytes) {
          callback(new Error('The installer download exceeds the signed manifest byte size.'));
          return;
        }
        hash.update(bytes);
        if (typeof onProgress === 'function') {
          try {
            onProgress(Object.freeze({
              downloadedBytes: totalBytes,
              totalBytes: trustedInstaller.sizeBytes,
              percent: Math.min(100, Math.floor((totalBytes / trustedInstaller.sizeBytes) * 100))
            }));
          } catch {
            // UI progress listeners must not interrupt package verification.
          }
        }
        callback(null, bytes);
      }
    });

    const source = Readable.fromWeb(response.body);
    const destination = fsNative.createWriteStream(temporaryPath, {
      fd: handle.fd,
      autoClose: false
    });
    if (signal) await pipeline(source, verifyChunk, destination, { signal });
    else await pipeline(source, verifyChunk, destination);
    if (signal?.aborted) throw signal.reason || new Error('The installer download was cancelled.');
    await handle.sync();
    const metadata = await handle.stat();
    if (!metadata.isFile() || metadata.size !== trustedInstaller.sizeBytes || totalBytes !== trustedInstaller.sizeBytes) {
      fail('The downloaded installer byte size does not match the signed manifest.');
    }

    const actualSha256 = hash.digest('hex');
    if (actualSha256 !== trustedInstaller.sha256) {
      fail('The downloaded installer SHA-256 does not match the signed manifest.');
    }
    if (trustedInstaller.format === 'appimage') {
      await handle.chmod(0o700);
    }

    await handle.close();
    handle = null;

    // A same-directory hard link atomically publishes the completed file without
    // replacing a file that another process may have created in the meantime.
    if (signal?.aborted) throw signal.reason || new Error('The installer download was cancelled.');
    try {
      await fs.link(temporaryPath, destinationPath);
    } catch (error) {
      if (error.code === 'EEXIST') {
        fail('The verified installer file already exists. Brightdesk will not overwrite it.');
      }
      throw error;
    }
    await fs.unlink(temporaryPath);
    temporaryCreated = false;

    return Object.freeze({
      applicationId: trustedInstaller.applicationId,
      version: trustedInstaller.version,
      filename: trustedInstaller.file,
      filePath: destinationPath,
      sizeBytes: trustedInstaller.sizeBytes,
      sha256: actualSha256,
      format: trustedInstaller.format,
      minimumOsVersion: trustedInstaller.minimumOsVersion,
      verified: true
    });
  } catch (error) {
    if (handle) {
      try { await handle.close(); } catch {}
      handle = null;
    }
    if (temporaryCreated) {
      try { await fs.unlink(temporaryPath); } catch {}
    }
    throw error;
  }
}

module.exports = {
  MAX_INSTALLER_BYTES,
  APPROVED_PRODUCTS,
  downloadVerifiedInstaller,
  validateVerifiedInstaller
};
