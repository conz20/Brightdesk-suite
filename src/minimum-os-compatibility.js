'use strict';

const PLATFORM_DETAILS = Object.freeze({
  win32: Object.freeze({ key: 'windows-x64', label: 'Windows' }),
  darwin: Object.freeze({ key: 'macos-universal', label: 'macOS' }),
  linux: Object.freeze({ key: 'linux-x64', label: 'Linux kernel' })
});

const MINIMUM_VERSION = /^(0|[1-9]\d*)(?:\.(0|[1-9]\d*)){0,3}$/;
const CURRENT_VERSION = /^((?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){0,3})(?:-[A-Za-z0-9][A-Za-z0-9._+-]*)?$/;

function parseVersionParts(value, { allowSuffix = false } = {}) {
  if (typeof value !== 'string' || value.length === 0 || value.length > 80 || value !== value.trim()) return null;
  const text = value;
  const match = allowSuffix ? CURRENT_VERSION.exec(text) : MINIMUM_VERSION.exec(text);
  if (!match || (!allowSuffix && match[0] !== text)) return null;
  const numericVersion = allowSuffix ? match[1] : match[0];
  const parts = numericVersion.split('.').map(Number);
  if (parts.some(part => !Number.isSafeInteger(part))) return null;
  return parts;
}

function compareParts(left, right) {
  const count = Math.max(left.length, right.length);
  for (let index = 0; index < count; index += 1) {
    const a = left[index] ?? 0;
    const b = right[index] ?? 0;
    if (a > b) return 1;
    if (a < b) return -1;
  }
  return 0;
}

function checkMinimumOsCompatibility({
  platform = process.platform,
  currentVersion,
  minimumOsVersion
} = {}) {
  const details = PLATFORM_DETAILS[platform];
  if (!details) {
    return Object.freeze({
      compatible: false,
      comparable: false,
      reason: 'unsupported-platform',
      platform: null,
      currentVersion: null,
      minimumOsVersion: null
    });
  }

  const required = parseVersionParts(minimumOsVersion);
  const current = parseVersionParts(currentVersion, { allowSuffix: platform === 'linux' });
  if (!required || !current) {
    return Object.freeze({
      compatible: false,
      comparable: false,
      reason: 'version-unavailable-or-invalid',
      platform: details.key,
      platformLabel: details.label,
      currentVersion: typeof currentVersion === 'string' ? currentVersion : null,
      minimumOsVersion: typeof minimumOsVersion === 'string' ? minimumOsVersion : null
    });
  }

  const comparison = compareParts(current, required);
  return Object.freeze({
    compatible: comparison >= 0,
    comparable: true,
    reason: comparison >= 0 ? 'supported' : 'below-minimum-version',
    platform: details.key,
    platformLabel: details.label,
    currentVersion: currentVersion.trim(),
    minimumOsVersion: minimumOsVersion.trim()
  });
}

function assertMinimumOsCompatibility(options = {}) {
  const result = checkMinimumOsCompatibility(options);
  if (result.compatible) return result;

  if (!result.comparable) {
    throw new Error('Brightdesk cannot verify this device against the signed minimum operating-system requirement. The installer is blocked.');
  }
  throw new Error(
    'This Brightdesk installer requires ' + result.platformLabel + ' version '
    + result.minimumOsVersion + ' or later. This device reports '
    + result.currentVersion + '. The installer is blocked.'
  );
}

module.exports = {
  PLATFORM_DETAILS,
  parseVersionParts,
  compareParts,
  checkMinimumOsCompatibility,
  assertMinimumOsCompatibility
};
