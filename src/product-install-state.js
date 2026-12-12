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

function matchingWindowsEntry(entries, productName) {
  const exactName = 'Brightdesk ' + productName;
  const matches = entries.filter(entry =>
    entry.displayName === exactName
    && typeof entry.uninstallString === 'string'
    && entry.uninstallString.length > 0
    && (!entry.publisher || entry.publisher === 'Brightdesk')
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
    if (!match) return makeUnknownResult(applicationId, entry.name, 'windows-uninstall-registry', 'no-registration-found');
    return resultFor(applicationId, entry.name, true, match.displayVersion, 'windows-uninstall-registry', {
      installLocation: match.installLocation || null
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
      if (metadata.isSymbolicLink() || !metadata.isDirectory()) continue;
      candidateSeen = true;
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
    return makeUnknownResult(applicationId, entry.name, 'macos-app-bundle',
      candidateSeen ? 'bundle-identity-mismatch' : 'no-standard-bundle-found');
  }));
}

async function detectLinuxInstallations({ execFile = defaultExecFile } = {}) {
  return Promise.all(Object.entries(PRODUCT_MANIFEST).map(async ([applicationId, entry]) => {
    const packageName = 'brightdesk-' + applicationId;
    try {
      const output = await execute(execFile, 'dpkg-query', [
        '-W',
        '-f=\${Status}\\t\${Version}\\n',
        packageName
      ]);
      const status = parseDpkgPackageStatus(output);
      if (status.installed === true) {
        return resultFor(applicationId, entry.name, true, status.version, 'dpkg-deb-package', { packageName });
      }
      return makeUnknownResult(applicationId, entry.name, 'dpkg-deb-package',
        status.installed === false ? 'deb-not-installed-portable-copy-possible' : 'package-state-incomplete');
    } catch (error) {
      if (error.code === 'ENOENT') {
        return makeUnknownResult(applicationId, entry.name, 'dpkg-deb-package', 'dpkg-query-unavailable');
      }
      if (error.code === 1 || /no packages found matching/i.test(error.stderr || '')) {
        // Missing DEB registration does not exclude an AppImage or portable install.
        return makeUnknownResult(applicationId, entry.name, 'dpkg-deb-package', 'deb-not-installed-portable-copy-possible');
      }
      return makeUnknownResult(applicationId, entry.name, 'dpkg-deb-package', 'package-query-failed');
    }
  }));
}

async function detectProductInstallations({
  platform = process.platform,
  architecture = process.arch,
  homeDir,
  fileSystem,
  execFile = defaultExecFile
} = {}) {
  if (platform === 'win32' && architecture === 'x64') {
    return detectWindowsInstallations({ execFile });
  }
  if (platform === 'darwin' && ['x64', 'arm64'].includes(architecture)) {
    return detectMacInstallations({ homeDir, fileSystem, execFile });
  }
  if (platform === 'linux' && architecture === 'x64') {
    return detectLinuxInstallations({ execFile });
  }

  return Object.entries(PRODUCT_MANIFEST).map(([applicationId, entry]) =>
    makeUnknownResult(applicationId, entry.name, 'unsupported-platform', 'installed-state-not-supported')
  );
}

module.exports = {
  WINDOWS_UNINSTALL_ROOTS,
  parseWindowsUninstallRegistry,
  parseDpkgPackageStatus,
  parseLinuxDesktopEntry,
  findLinuxAppImageRegistration,
  detectLinuxInstallations,
  detectProductInstallations,
  detectWindowsInstallations,
  detectMacInstallations,
  detectLinuxInstallations
};
