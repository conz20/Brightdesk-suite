#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

function findAppBundles(root) {
  if (!fs.existsSync(root)) return [];
  const result = [];
  const pending = [root];

  while (pending.length) {
    const current = pending.pop();
    let entries;
    try {
      entries = fs.readdirSync(current, { withFileTypes: true });
    } catch (error) {
      throw new Error('Unable to inspect the macOS build output directory: ' + error.message);
    }

    for (const entry of entries) {
      if (!entry.isDirectory() || entry.isSymbolicLink()) continue;
      const fullPath = path.join(current, entry.name);
      if (entry.name.endsWith('.app')) {
        result.push(fullPath);
        continue;
      }
      // electron-builder's intermediate single-architecture app trees are not
      // installer outputs. Only verify the merged app bundles.
      if (entry.name.endsWith('-x64-temp') || entry.name.endsWith('-arm64-temp')) continue;
      pending.push(fullPath);
    }
  }

  return result.sort();
}

function inspectUniversalArchitectures(helperPath) {
  const output = execFileSync('xcrun', ['lipo', '-archs', helperPath], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: false,
    windowsHide: true
  });
  return output.trim().split(/\s+/).filter(Boolean);
}

function verifyMacOSSystemFontHelpers({
  releaseRoot = path.resolve(__dirname, '..', 'release'),
  inspectArchitectures = inspectUniversalArchitectures
} = {}) {
  if (typeof releaseRoot !== 'string' || !path.isAbsolute(releaseRoot)) {
    throw new TypeError('releaseRoot must be an absolute path.');
  }

  const appBundles = findAppBundles(releaseRoot);
  if (appBundles.length === 0) {
    throw new Error('No packaged macOS app bundle was found under ' + releaseRoot);
  }

  const verifiedHelpers = [];
  for (const appBundle of appBundles) {
    const helperPath = path.join(
      appBundle,
      'Contents',
      'Resources',
      'native',
      'system-font-discovery',
      'brightdesk-font-discovery'
    );

    let info;
    try {
      info = fs.statSync(helperPath);
    } catch (error) {
      if (error.code === 'ENOENT' || error.code === 'ENOTDIR') {
        throw new Error('The packaged app native system-font helper is missing: ' + helperPath);
      }
      throw error;
    }

    if (!info.isFile()) {
      throw new Error('The packaged native system-font helper is not a regular file: ' + helperPath);
    }
    try {
      fs.accessSync(helperPath, fs.constants.X_OK);
    } catch {
      throw new Error('The packaged native system-font helper must be executable: ' + helperPath);
    }

    const architectures = inspectArchitectures(helperPath);
    const uniqueArchitectures = [...new Set(architectures)];
    if (!uniqueArchitectures.includes('arm64') || !uniqueArchitectures.includes('x86_64')) {
      throw new Error(
        'The packaged macOS system-font helper must contain both arm64 and x86_64 slices: ' +
        helperPath + ' (found ' + uniqueArchitectures.join(', ') + ')'
      );
    }

    verifiedHelpers.push({
      appBundle,
      helperPath,
      architectures: ['arm64', 'x86_64']
    });
  }

  return { appBundles, verifiedHelpers };
}

if (require.main === module) {
  try {
    const result = verifyMacOSSystemFontHelpers({
      releaseRoot: path.resolve(process.argv[2] || path.join(__dirname, '..', 'release'))
    });
    console.log('Verified the universal Brightdesk system-font helper in ' + result.verifiedHelpers.length + ' macOS app bundle(s):');
    for (const item of result.verifiedHelpers) {
      console.log('- ' + path.relative(process.cwd(), item.appBundle) + ': arm64 + x86_64');
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = {
  findAppBundles,
  inspectUniversalArchitectures,
  verifyMacOSSystemFontHelpers
};
