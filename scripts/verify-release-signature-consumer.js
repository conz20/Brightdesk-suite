'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const packageConfig = require('../package.json');
const { verifyBrightdeskReleaseManifest } = require('./release-manifest-trust');
const { TRUSTED_RELEASE_KEYS } = require('./release-trusted-keys');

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

  const [manifestBytes, signatureBytes] = await Promise.all([
    fs.readFile(manifestPath),
    fs.readFile(signaturePath)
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
      const handle = await fs.open(file, 'r');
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

      if (hash.digest('hex') !== artifact.sha256.toLowerCase()) {
        throw new Error('The final release bundle SHA-256 does not match its signed manifest for ' + artifact.file + '.');
      }
      verifiedBytes += 1;
    }
  }

  if (verification.manifest.repositories.length !== 11 || verifiedBytes !== 66) {
    throw new Error('The final signed release bundle must contain exactly 11 targets and 66 verified installers.');
  }

  return Object.freeze({
    valid: true,
    releaseVersion: verification.manifest.releaseVersion,
    keyId: verification.keyId,
    repositoryCount: verification.manifest.repositories.length,
    artifactCount: verifiedBytes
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
    + ' repositories and ' + result.artifactCount + ' actual installer files.\n'
  );
}

if (require.main === module) {
  main().catch(error => {
    process.stderr.write('Final Brightdesk signed release verification failed: ' + (error.message || 'unknown error') + '\n');
    process.exitCode = 1;
  });
}

module.exports = { verifyReleaseSignatureConsumer };
