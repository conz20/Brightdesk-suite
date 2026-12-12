#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const packageConfig = require('../package.json');

const PACKAGE_SUFFIXES = Object.freeze({
  win: Object.freeze(['.exe']),
  mac: Object.freeze(['.dmg', '.pkg', '.zip']),
  linux: Object.freeze(['.AppImage', '.deb'])
});

function collectFiles(directory) {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => path.join(directory, entry.name));
}

function expectedArtifactNames(platform, version = packageConfig.version) {
  if (!PACKAGE_SUFFIXES[platform]) throw new Error(`Unsupported platform: ${platform}`);
  if (typeof version !== 'string' || !/^\\d+\\.\\d+\\.\\d+$/.test(version)) {
    throw new Error('A stable Brightdesk release version is required.');
  }

  const suitePackages = {
    win: [`Brightdesk-Office-Suite-${version}-x64.exe`],
    mac: [
      `Brightdesk-Office-Suite-${version}-universal.dmg`,
      `Brightdesk-Office-Suite-${version}-universal.pkg`,
      `Brightdesk-Office-Suite-${version}-universal.zip`
    ],
    linux: [
      `Brightdesk-Office-Suite-${version}-x86_64.AppImage`,
      `brightdesk-office-suite-${version}-amd64.deb`
    ]
  };
  const legalFiles = {
    win: [
      'Brightdesk-Windows-TERMS_AND_CONDITIONS.txt',
      'Brightdesk-Windows-LICENSE.txt',
      'Brightdesk-Windows-THIRD_PARTY_NOTICES.md'
    ],
    mac: [
      'Brightdesk-macOS-TERMS_AND_CONDITIONS.txt',
      'Brightdesk-macOS-LICENSE.txt',
      'Brightdesk-macOS-THIRD_PARTY_NOTICES.md'
    ],
    linux: [
      'Brightdesk-Install-Linux.sh',
      'Brightdesk-Linux-TERMS_AND_CONDITIONS.txt',
      'Brightdesk-Linux-LICENSE.txt',
      'Brightdesk-Linux-THIRD_PARTY_NOTICES.md'
    ]
  };
  return Object.freeze([...suitePackages[platform], ...legalFiles[platform]]);
}

function sha256File(file) {
  const hash = crypto.createHash('sha256');
  const fd = fs.openSync(file, 'r');
  const buffer = Buffer.allocUnsafe(1024 * 1024);
  try {
    let bytesRead;
    do {
      bytesRead = fs.readSync(fd, buffer, 0, buffer.length, null);
      if (bytesRead > 0) hash.update(buffer.subarray(0, bytesRead));
    } while (bytesRead > 0);
  } finally {
    fs.closeSync(fd);
  }
  return hash.digest('hex');
}

function verifyArtifacts({ directory, platform, version = packageConfig.version }) {
  const expectedNames = expectedArtifactNames(platform, version);
  const files = collectFiles(directory);
  const packageNames = expectedNames.filter(name => PACKAGE_SUFFIXES[platform].some(suffix => name.endsWith(suffix)));
  const selectedFiles = [];

  for (const expectedName of packageNames) {
    const suffix = PACKAGE_SUFFIXES[platform].find(item => expectedName.endsWith(item));
    const matches = files.filter(file => path.basename(file).toLowerCase().endsWith(suffix.toLowerCase()));
    if (matches.length === 0) {
      throw new Error(`Missing expected ${platform} release artifact: ${expectedName}. Found ${files.map(file => path.basename(file)).join(', ') || 'none'}.`);
    }
    if (matches.length > 1) {
      throw new Error(`Expected one ${platform} ${suffix} installer, found ${matches.length}: ${matches.map(file => path.basename(file)).join(', ')}.`);
    }
    if (path.basename(matches[0]) !== expectedName) {
      throw new Error(`The ${platform} installer must use the exact expected file name ${expectedName}; found ${path.basename(matches[0])}.`);
    }
    selectedFiles.push(matches[0]);
  }

  for (const expectedName of expectedNames.filter(name => !packageNames.includes(name))) {
    const matches = files.filter(file => path.basename(file) === expectedName);
    if (matches.length !== 1) {
      throw new Error(`Missing expected ${platform} release support file: ${expectedName}.`);
    }
    selectedFiles.push(matches[0]);
  }

  const rows = selectedFiles.sort().map(file => {
    const bytes = fs.statSync(file).size;
    if (bytes <= 0) throw new Error(`Release artifact is empty: ${file}`);
    return {
      file: path.relative(directory, file).split(path.sep).join('/'),
      bytes,
      sha256: sha256File(file)
    };
  });
  const checksumFile = path.join(directory, `Brightdesk-SHA256SUMS-${platform.toUpperCase()}.txt`);
  fs.writeFileSync(checksumFile, `${rows.map(row => `${row.sha256}  ${row.file}`).join('\\n')}\\n`);
  return { platform, files: rows, checksumFile };
}

if (require.main === module) {
  const platform = process.argv[2];
  const directory = path.resolve(process.argv[3] || path.join(__dirname, '..', 'release'));
  try {
    const result = verifyArtifacts({ directory, platform });
    console.log(`Verified ${result.files.length} ${platform} release artifact(s):`);
    for (const file of result.files) console.log(`- ${file.file} (${file.bytes} bytes, SHA-256 ${file.sha256})`);
    console.log(`Checksums written to ${result.checksumFile}`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = { expectedArtifactNames, sha256File, verifyArtifacts };
