'use strict';

const path = require('node:path');
const { execFile: defaultExecFile } = require('node:child_process');
const { PRODUCT_MANIFEST } = require('./product-launcher');
const { compareStableReleaseVersions } = require('./release-manifest-trust');

const WINDOWS_UNINSTALL_ROOTS = Object.freeze([
  'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall',
  'HKLM\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall',
  'HKLM\\Software\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall'
]);

function parseWindowsUninstallRegistry(output) {
  const entries = [];
  let current = null;

  for (const line of String(output || '').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (/^HKEY_/i.test(trimmed)) {
      if (current) entries.push(current);
      current = { registryKey: trimmed };
      continue;
    }
    if (!current) continue;

    const match = /^\s*(DisplayName|DisplayVersion|Publisher|UninstallString|InstallLocation)\s+REG_\w+\s+(.+?)\s*$/i.exec(line);
    if (!match) continue;
    const property = {
      displayname: 'displayName',
      displayversion: 'displayVersion',
      publisher: 'publisher',
      uninstallstring: 'uninstallString',
      installlocation: 'installLocation'
    }[match[1].toLowerCase()];
    current[property] = match[2].trim();
  }

  if (current) entries.push(current);
  return entries;
}

function parseDpkgPackageStatus(output) {
  const line = String(output || '').trim().split(/\r?\n/)[0] || '';
  const separator = line.indexOf('\t');
  if (separator < 0) return { installed: null, version: null };

  const status = line.slice(0, separator).trim();
  const versionText = line.slice(separator + 1).trim();
  const version = compareStableReleaseVersions(versionText, versionText) === 0
    ? versionText
    : null;

  if (status === 'install ok installed') return { installed: true, version };
  if (status === 'deinstall ok config-files' || status === 'purge ok not-installed') {
    return { installed: false, version };
  }
  return { installed: null, version };
}

function execute(execFile, file, args, options = {}) {
  return new Promise((resolve, reject) => {
    execFile(file, args, {
      encoding: 'utf8',
      windowsHide: true,
      timeout: 10_000,
      maxBuffer: 2 * 1024 * 1024,
      shell: false,
      ...options
    }, (error, stdout, stderr) => {
      if (error) {
        error.stdout = stdout;
        error.stderr = stderr;
        reject(error);
        return;
      }
      resolve(String(stdout || ''));
    });
  });
}

function isStableVersion(value) {
  return typeof value === 'string'
    && compareStableReleaseVersions(value, value) === 0;
}

function makeUnknownResult(applicationId, name, source, reason) {
  return Object.freeze({
    applicationId,
    name,
    installed: null,
    version: null,
    source,
    reason
  });
}

function resultFor(applicationId, name, installed, version, source, details = {}) {
  return Object.freeze({
    applicationId,
    name,
    installed,
    version: isStableVersion(version) ? version : null,
    source,
    ...details
  });
}

function parseWindowsUninstallerPath(entry, productName) {
  if (!entry || typeof entry.uninstallString !== 'string'
    || typeof entry.installLocation !== 'string'
    || !path.win32.isAbsolute(entry.installLocation)) return null;

  const match = /^\s*"([^"]+)"(?:\s.*)?$/.exec(entry.uninstallString.trim());
  if (!match) return null;
  const executable = path.win32.normalize(match[1]);
  const expectedName = 'Uninstall Brightdesk ' + productName + '.exe';
  if (!path.win32.isAbsolute(executable)
    || path.win32.basename(executable).toLowerCase() !== expectedName.toLowerCase()
    || path.win32.dirname(path.win32.resolve(executable)).toLowerCase()
      !== path.win32.resolve(entry.installLocation).toLowerCase()) return null;
  return path.win32.resolve(executable);
}

function matchingWindowsEntry(entries, productName) {
  const exactName = 'Brightdesk ' + productName;
  const matches = entries.filter(entry =>
    entry.displayName === exactName
    && typeof entry.uninstallString === 'string'
    && entry.uninstallString.length > 0
    && entry.publisher === 'Brightdesk'
  );

  if (matches.length === 0) return null;
  matches.sort((left, right) => {
    const a = isStableVersion(left.displayVersion) ? left.displayVersion : '0.0.0';
    const b = isStableVersion(right.displayVersion) ? right.displayVersion : '0.0.0';
    return compareStableReleaseVersions(b, a) || 0;
  });
  return matches[0];
}

async function detectWindowsInstallations({ execFile = defaultExecFile } = {}) {
  const entries = [];
  let registryAvailable = false;

  for (const root of WINDOWS_UNINSTALL_ROOTS) {
    try {
      const output = await execute(execFile, 'reg.exe', ['query', root, '/s']);
      registryAvailable = true;
      entries.push(...parseWindowsUninstallRegistry(output));
    } catch (error) {
      // ERROR_FILE_NOT_FOUND (2) and the reg.exe "unable to find" result (1)
      // mean the hive/path contains no matching registration.
      if (error.code === 1 || error.code === 2) {
        registryAvailable = true;
        continue;
      }
      // Access denied and other failures do not prove absence.
      return Object.entries(PRODUCT_MANIFEST).map(([applicationId, entry]) =>
        makeUnknownResult(applicationId, entry.name, 'windows-uninstall-registry', 'registry-query-failed')
      );
    }
  }

  return Object.entries(PRODUCT_MANIFEST).map(([applicationId, entry]) => {
    if (!registryAvailable) {
      return makeUnknownResult(applicationId, entry.name, 'windows-uninstall-registry', 'registry-unavailable');
    }
    const match = matchingWindowsEntry(entries, entry.name);
    if (!match) return resultFor(applicationId, entry.name, false, null, 'windows-uninstall-registry', { reason: 'no-registration-found' });
    return resultFor(applicationId, entry.name, true, match.displayVersion, 'windows-uninstall-registry', {
      installLocation: match.installLocation || null,
      uninstallerPath: parseWindowsUninstallerPath(match, entry.name)
    });
  });
}

async function readMacBundleVersion({
  applicationId,
  entry,
  appPath,
  fileSystem,
  execFile
}) {
  const infoPath = path.join(appPath, 'Contents', 'Info.plist');
  let infoStat;
  try {
    infoStat = await fileSystem.lstat(infoPath);
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    return makeUnknownResult(applicationId, entry.name, 'macos-app-bundle', 'bundle-info-unreadable');
  }
  if (infoStat.isSymbolicLink() || !infoStat.isFile()) {
    return makeUnknownResult(applicationId, entry.name, 'macos-app-bundle', 'bundle-info-not-regular');
  }

  let bundleId;
  try {
    bundleId = (await execute(execFile, '/usr/bin/plutil', [
      '-extract', 'CFBundleIdentifier', 'raw', '-o', '-', infoPath
    ])).trim();
  } catch {
    return makeUnknownResult(applicationId, entry.name, 'macos-app-bundle', 'bundle-info-unreadable');
  }
  if (bundleId !== entry.bundleId) return null;

  let version = null;
  try {
    version = (await execute(execFile, '/usr/bin/plutil', [
      '-extract', 'CFBundleShortVersionString', 'raw', '-o', '-', infoPath
    ])).trim();
  } catch {
    // The matching bundle identifier confirms the app; its version remains unknown.
  }

  return resultFor(applicationId, entry.name, true, version, 'macos-app-bundle', {
    installLocation: appPath
  });
}

async function detectMacInstallations({
  homeDir,
  fileSystem = require('node:fs/promises'),
  execFile = defaultExecFile
} = {}) {
  const home = homeDir || process.env.HOME || '';
  const roots = ['/Applications', path.join(home, 'Applications')];

  return Promise.all(Object.entries(PRODUCT_MANIFEST).map(async ([applicationId, entry]) => {
    let candidateSeen = false;
    for (const root of roots) {
      const appPath = path.join(root, 'Brightdesk ' + entry.name + '.app');
      let metadata;
      try {
        metadata = await fileSystem.lstat(appPath);
      } catch (error) {
        if (error.code === 'ENOENT') continue;
        return makeUnknownResult(applicationId, entry.name, 'macos-app-bundle', 'bundle-location-unreadable');
      }
      candidateSeen = true;
      if (metadata.isSymbolicLink() || !metadata.isDirectory()) continue;
      const result = await readMacBundleVersion({
        applicationId,
        entry,
        appPath,
        fileSystem,
        execFile
      });
      if (result?.installed === true) return result;
      if (result?.installed === null) return result;
    }
    if (candidateSeen) {
      return makeUnknownResult(applicationId, entry.name, 'macos-app-bundle', 'bundle-identity-mismatch');
    }
    return resultFor(applicationId, entry.name, false, null, 'macos-app-bundle', {
      reason: 'no-standard-bundle-found'
    });
  }));
}

function parseLinuxDesktopEntry(contents) {
  const values = Object.create(null);
  let inDesktopEntry = false;

  for (const rawLine of String(contents || '').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;

    const section = /^\[([^\]]+)\]$/.exec(line);
    if (section) {
      inDesktopEntry = section[1] === 'Desktop Entry';
      continue;
    }
    if (!inDesktopEntry) continue;

    const separator = line.indexOf('=');
    if (separator <= 0) continue;
    const key = line.slice(0, separator).trim();
    if (!Object.hasOwn(values, key)) {
      values[key] = line.slice(separator + 1).trim();
    }
  }

  const command = values.Exec || '';
  let execPath = null;

  if (command.startsWith('"')) {
    let parsed = '';
    let escaped = false;
    let closed = false;

    for (let index = 1; index < command.length; index += 1) {
      const character = command[index];
      if (escaped) {
        parsed += character;
        escaped = false;
      } else if (character === '\\') {
        escaped = true;
      } else if (character === '"') {
        closed = true;
        break;
      } else {
        parsed += character;
      }
    }
    if (closed && !escaped) execPath = parsed;
  } else {
    const firstToken = command.split(/\s+/, 1)[0];
    execPath = firstToken || null;
  }

  return Object.freeze({
    type: values.Type || null,
    name: values.Name || null,
    execPath,
    version: values['X-Brightdesk-Version'] || null
  });
}

async function findLinuxAppImageRegistration({
  applicationId,
  entry,
  homeDir,
  env,
  fileSystem,
  verifyAppImage
}) {
  const home = homeDir || env.HOME || '';
  const dataHome = env.XDG_DATA_HOME || path.join(home, '.local', 'share');
  const applicationDirectories = [...new Set([
    path.join(dataHome, 'applications'),
    path.join(home, '.local', 'share', 'applications'),
    '/usr/local/share/applications',
    '/usr/share/applications'
  ])];
  let unreadableRegistration = false;

  for (const directory of applicationDirectories) {
    const desktopPath = path.join(directory, entry.desktopFile);
    let desktopStat;

    try {
      desktopStat = await fileSystem.lstat(desktopPath);
    } catch (error) {
      if (error.code === 'ENOENT') continue;
      unreadableRegistration = true;
      continue;
    }

    if (desktopStat.isSymbolicLink()
      || !desktopStat.isFile()
      || !Number.isSafeInteger(desktopStat.size)
      || desktopStat.size <= 0
      || desktopStat.size > 64 * 1024) {
      unreadableRegistration = true;
      continue;
    }

    let desktopContents;
    try {
      desktopContents = await fileSystem.readFile(desktopPath, 'utf8');
    } catch {
      unreadableRegistration = true;
      continue;
    }

    const desktop = parseLinuxDesktopEntry(desktopContents);
    if (desktop.type !== 'Application'
      || desktop.name !== 'Brightdesk ' + entry.name
      || typeof desktop.execPath !== 'string'
      || !path.isAbsolute(desktop.execPath)
      || !desktop.execPath.toLowerCase().endsWith('.appimage')) {
      unreadableRegistration = true;
      continue;
    }

    let imageStat;
    try {
      imageStat = await fileSystem.lstat(desktop.execPath);
    } catch {
      unreadableRegistration = true;
      continue;
    }

    if (imageStat.isSymbolicLink()
      || !imageStat.isFile()
      || !Number.isSafeInteger(imageStat.size)
      || imageStat.size <= 0
      || imageStat.size > 4 * 1024 * 1024 * 1024
      || (imageStat.mode & 0o111) === 0) {
      unreadableRegistration = true;
      continue;
    }

    if (typeof verifyAppImage !== 'function') {
      return makeUnknownResult(
        applicationId,
        entry.name,
        'linux-appimage-desktop-entry',
        'signed-appimage-verifier-unavailable'
      );
    }

    let signedPackage;
    try {
      signedPackage = await verifyAppImage({
        applicationId,
        filePath: desktop.execPath
      });
    } catch {
      signedPackage = false;
    }

    const verified = signedPackage === true || signedPackage?.verified === true;
    if (!verified) {
      return makeUnknownResult(
        applicationId,
        entry.name,
        'linux-appimage-desktop-entry',
        'appimage-does-not-match-signed-release'
      );
    }

    const signedVersion = signedPackage && typeof signedPackage === 'object'
      ? signedPackage.version
      : null;

    return resultFor(
      applicationId,
      entry.name,
      true,
      signedVersion,
      'linux-appimage-desktop-entry',
      {
        installLocation: desktop.execPath,
        desktopFile: desktopPath
      }
    );
  }

  return makeUnknownResult(
    applicationId,
    entry.name,
    'linux-appimage-desktop-entry',
    unreadableRegistration
      ? 'appimage-desktop-registration-unreadable'
      : 'no-appimage-desktop-registration'
  );
}

async function detectLinuxInstallations({
  execFile = defaultExecFile,
  fileSystem = require('node:fs/promises'),
  homeDir,
  env = process.env,
  verifyAppImage
} = {}) {
  return Promise.all(Object.entries(PRODUCT_MANIFEST).map(async ([applicationId, entry]) => {
    const packageName = 'brightdesk-' + applicationId;
    let packageQueryReason = null;
    let packageConfirmedRemoved = false;

    try {
      const output = await execute(execFile, 'dpkg-query', [
        '-W',
        '-f=\${Status}\\t\${Version}\\n',
        packageName
      ]);
      const status = parseDpkgPackageStatus(output);
      if (status.installed === true) {
        return resultFor(
          applicationId,
          entry.name,
          true,
          status.version,
          'dpkg-deb-package',
          { packageName }
        );
      }
      if (status.installed === false) packageConfirmedRemoved = true;
      packageQueryReason = 'deb-not-registered';
    } catch (error) {
      if (error.code === 'ENOENT') {
        packageQueryReason = 'dpkg-query-unavailable';
      } else if (error.code === 1 || /no packages found matching/i.test(error.stderr || '')) {
        packageQueryReason = 'deb-not-registered';
      } else {
        packageQueryReason = 'package-query-failed';
      }
    }

    const appImage = await findLinuxAppImageRegistration({
      applicationId,
      entry,
      homeDir,
      env,
      fileSystem,
      verifyAppImage
    });
    if (appImage.installed === true) return appImage;
    if (packageConfirmedRemoved && appImage.reason === 'no-appimage-desktop-registration') {
      return resultFor(applicationId, entry.name, false, null, 'linux-install-record', {
        reason: 'no-registered-installation-found'
      });
    }
    // A missing DEB or desktop registration does not prove that a portable
    // AppImage is absent; it may be stored or launched without registration.
    return makeUnknownResult(
      applicationId,
      entry.name,
      'linux-install-record',
      appImage.reason || packageQueryReason || 'installation-not-confirmed'
    );
  }));
}
async function detectProductInstallations({
  platform = process.platform,
  architecture = process.arch,
  homeDir,
  fileSystem,
  env = process.env,
  verifyAppImage,
  execFile = defaultExecFile
} = {}) {
  if (platform === 'win32' && architecture === 'x64') {
    return detectWindowsInstallations({ execFile });
  }
  if (platform === 'darwin' && ['x64', 'arm64'].includes(architecture)) {
    return detectMacInstallations({ homeDir, fileSystem, execFile });
  }
  if (platform === 'linux' && architecture === 'x64') {
    return detectLinuxInstallations({ execFile, fileSystem, homeDir, env, verifyAppImage });
  }

  return Object.entries(PRODUCT_MANIFEST).map(([applicationId, entry]) =>
    makeUnknownResult(applicationId, entry.name, 'unsupported-platform', 'installed-state-not-supported')
  );
}

module.exports = {
  WINDOWS_UNINSTALL_ROOTS,
  parseWindowsUninstallRegistry,
  parseWindowsUninstallerPath,
  parseDpkgPackageStatus,
  parseLinuxDesktopEntry,
  findLinuxAppImageRegistration,
  detectLinuxInstallations,
  detectProductInstallations,
  detectWindowsInstallations,
  detectMacInstallations
};
