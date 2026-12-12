'use strict';

const fs = require('node:fs/promises');
const fsNative = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const packageConfig = require('../package.json');
const { verifyBrightdeskReleaseManifest } = require('../src/release-manifest-trust');
const { TRUSTED_RELEASE_KEYS } = require('../src/release-trusted-keys');

const MAX_MANIFEST_BYTES = 1024 * 1024;
const MAX_SIGNATURE_BYTES = 16 * 1024;
const NOFOLLOW = fsNative.constants.O_NOFOLLOW || 0;

function stateChanged(before, after) {
  return !after.isFile()
    || before.dev !== after.dev
    || before.ino !== after.ino
    || before.size !== after.size
    || before.mtimeMs !== after.mtimeMs
    || before.ctimeMs !== after.ctimeMs;
}

async function readBoundedRegularFile(filePath, maxBytes, label) {
  const before = await fs.lstat(filePath);
  if (before.isSymbolicLink() || !before.isFile() || before.size <= 0 || before.size > maxBytes) {
    throw new Error(label + ' must be a non-empty regular file within its size limit.');
  }

  let handle;
  try {
    handle = await fs.open(filePath, fsNative.constants.O_RDONLY | NOFOLLOW);
    const opened = await handle.stat();
    if (stateChanged(before, opened)) throw new Error(label + ' changed while it was being opened.');
    const bytes = await handle.readFile();
    const after = await handle.stat();
    if (bytes.length !== before.size || stateChanged(opened, after)) {
      throw new Error(label + ' changed while it was being read.');
    }
    return bytes;
  } finally {
    if (handle) await handle.close();
  }
}

async function collectRegularFiles(directory) {
  const metadata = await fs.lstat(directory);
  if (metadata.isSymbolicLink() || !metadata.isDirectory()) {
    throw new Error('The collected Brightdesk release bundle must contain only regular files and real directories.');
  }
  const result = [];
  for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isSymbolicLink()) {
      throw new Error('A symbolic link was found in the collected Brightdesk release bundle.');
    }
    if (entry.isDirectory()) {
      result.push(...await collectRegularFiles(fullPath));
    } else if (entry.isFile()) {
      result.push(fullPath);
    } else {
      throw new Error('A non-regular entry was found in the collected Brightdesk release bundle.');
    }
  }
  return result;
}

async function verifyReleaseSignatureConsumer({
  manifestPath,
  signaturePath,
  releaseRoot,
  trustedKeys = TRUSTED_RELEASE_KEYS,
  installedVersion = packageConfig.version
} = {}) {
  for (const [value, label] of [
    [manifestPath, 'A release manifest path'],
    [signaturePath, 'A detached signature path'],
    [releaseRoot, 'A collected release root']
  ]) {
    if (typeof value !== 'string' || !path.isAbsolute(value)) {
      throw new TypeError(label + ' must be absolute.');
    }
  }

  if (!trustedKeys || typeof trustedKeys !== 'object' || Array.isArray(trustedKeys)
    || Object.keys(trustedKeys).length === 0) {
    throw new Error('The Suite has no owner-approved public key pinned for customer release verification.');
  }

  const root = path.resolve(releaseRoot);
  const manifestAbsolute = path.resolve(manifestPath);
  const signatureAbsolute = path.resolve(signaturePath);
  const isWithinRoot = candidate => {
    const relativePath = path.relative(root, candidate);
    return relativePath !== ''
      && relativePath !== '..'
      && !relativePath.startsWith('..' + path.sep)
      && !path.isAbsolute(relativePath);
  };
  if (!isWithinRoot(manifestAbsolute) || !isWithinRoot(signatureAbsolute)) {
    throw new Error('The signed manifest and signature must be inside the collected release bundle.');
  }

  const [manifestBytes, signatureBytes] = await Promise.all([
    readBoundedRegularFile(manifestAbsolute, MAX_MANIFEST_BYTES, 'Brightdesk release manifest'),
    readBoundedRegularFile(signatureAbsolute, MAX_SIGNATURE_BYTES, 'Brightdesk manifest signature')
  ]);
  const verification = verifyBrightdeskReleaseManifest({
    manifestBytes,
    signatureBytes,
    trustedKeys
  });

  if (verification.manifest.releaseVersion !== installedVersion) {
    throw new Error('The signed release version does not match the Suite source version selected for this release.');
  }

  const allFiles = await collectRegularFiles(releaseRoot);
  const byFilename = new Map();
  for (const file of allFiles) {
    const filename = path.basename(file);
    const entries = byFilename.get(filename) || [];
    entries.push(file);
    byFilename.set(filename, entries);
  }

  let verifiedBytes = 0;
  const checksumRows = [];
  for (const repository of verification.manifest.repositories) {
    for (const artifact of repository.artifacts) {
      const matches = byFilename.get(artifact.file) || [];
      if (matches.length !== 1) {
        throw new Error('The final release bundle must contain exactly one copy of ' + artifact.file + '.');
      }
      const file = matches[0];
      const metadata = await fs.lstat(file);
      if (metadata.isSymbolicLink() || !metadata.isFile() || metadata.size !== artifact.sizeBytes) {
        throw new Error('The final release bundle size does not match its signed manifest for ' + artifact.file + '.');
      }

      const hash = crypto.createHash('sha256');
      const handle = await fs.open(file, fsNative.constants.O_RDONLY | NOFOLLOW);
      try {
        const before = await handle.stat();
        if (!before.isFile() || before.size !== metadata.size || before.ino !== metadata.ino || before.dev !== metadata.dev) {
          throw new Error('Installer changed during final signed-bundle verification: ' + artifact.file);
        }
        const stream = handle.createReadStream({ autoClose: false });
        for await (const chunk of stream) hash.update(chunk);
        const after = await handle.stat();
        if (after.size !== before.size || after.ino !== before.ino || after.dev !== before.dev
          || after.mtimeMs !== before.mtimeMs || after.ctimeMs !== before.ctimeMs) {
          throw new Error('Installer changed during final signed-bundle verification: ' + artifact.file);
        }
      } finally {
        await handle.close();
      }

      const digest = hash.digest('hex');
      if (digest !== artifact.sha256.toLowerCase()) {
        throw new Error('The final release bundle SHA-256 does not match its signed manifest for ' + artifact.file + '.');
      }
      checksumRows.push({ file: artifact.file, sha256: digest });
      verifiedBytes += 1;
    }
  }

  if (verification.manifest.repositories.length !== 11 || verifiedBytes !== 66) {
    throw new Error('The final signed release bundle must contain exactly 11 targets and 66 verified installers.');
  }

  checksumRows.push({
    file: path.basename(manifestPath),
    sha256: crypto.createHash('sha256').update(manifestBytes).digest('hex')
  });
  checksumRows.push({
    file: path.basename(signaturePath),
    sha256: crypto.createHash('sha256').update(signatureBytes).digest('hex')
  });
  checksumRows.sort((left, right) => left.file.localeCompare(right.file));

  const checksumPath = path.join(path.dirname(manifestAbsolute), 'SHA256SUMS.txt');
  await fs.writeFile(
    checksumPath,
    checksumRows.map(row => row.sha256 + '  ' + row.file).join('\n') + '\n',
    { flag: 'wx', mode: 0o644 }
  );

  return Object.freeze({
    valid: true,
    releaseVersion: verification.manifest.releaseVersion,
    keyId: verification.keyId,
    repositoryCount: verification.manifest.repositories.length,
    artifactCount: verifiedBytes,
    checksumEntries: checksumRows.length,
    checksumPath
  });
}

async function main() {
  const [manifestArgument, signatureArgument, releaseRootArgument, ...extra] = process.argv.slice(2);
  if (!manifestArgument || !signatureArgument || !releaseRootArgument || extra.length) {
    throw new Error('Usage: node scripts/verify-release-signature-consumer.js <manifest> <signature> <release-root>');
  }
  const result = await verifyReleaseSignatureConsumer({
    manifestPath: path.resolve(manifestArgument),
    signaturePath: path.resolve(signatureArgument),
    releaseRoot: path.resolve(releaseRootArgument)
  });
  process.stdout.write(
    'Verified the signed Brightdesk release with ' + result.repositoryCount
    + ' repositories and ' + result.artifactCount + ' actual installer files; '
    + result.checksumEntries + ' files are listed in SHA256SUMS.txt.\n'
  );
}

if (require.main === module) {
  main().catch(error => {
    process.stderr.write('Final Brightdesk signed release verification failed: ' + (error.message || 'unknown error') + '\n');
    process.exitCode = 1;
  });
}

module.exports = { verifyReleaseSignatureConsumer };
