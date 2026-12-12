'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { createHash, generateKeyPairSync, sign } = require('node:crypto');
const { RELEASE_TARGETS, RELEASE_ARTIFACTS } = require('../scripts/prepare-signed-release');
const { verifyReleaseSignatureConsumer } = require('../scripts/verify-release-signature-consumer');
const { createReleaseToolsInstallationToken } = require('../scripts/create-release-tools-token');

async function signedBundle(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'brightdesk-release-consumer-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const releaseRoot = path.join(root, 'release');
  await fs.mkdir(releaseRoot);

  const { privateKey, publicKey } = generateKeyPairSync('ed25519');
  const repositories = [];
  for (const target of RELEASE_TARGETS) {
    const artifacts = [];
    for (const artifact of RELEASE_ARTIFACTS) {
      const filename = target.name + '-' + artifact.platform + '-' + artifact.format + artifact.extension;
      const folder = path.join(releaseRoot, artifact.directory, target.id || 'suite');
      await fs.mkdir(folder, { recursive: true });
      const bytes = Buffer.from(target.name + ' signed installer ' + artifact.format);
      await fs.writeFile(path.join(folder, filename), bytes);
      artifacts.push({
        platform: artifact.platform,
        format: artifact.format,
        file: filename,
        sizeBytes: bytes.length,
        sha256: createHash('sha256').update(bytes).digest('hex'),
        minimumOsVersion: ({
          'windows-x64': '10.0.19045',
          'macos-universal': '13.0.0',
          'linux-x64': '6.1.0'
        })[artifact.platform]
      });
    }
    repositories.push({
      name: target.name,
      version: '0.1.0',
      buildSource: {
        repository: 'conz20/Brightdesk-suite',
        commit: '1234567890abcdef1234567890abcdef12345678'
      },
      artifacts
    });
  }

  const manifest = {
    schemaVersion: 1,
    releaseVersion: '0.1.0',
    createdAt: '2026-12-12T00:00:00Z',
    repositories
  };
  const manifestBytes = Buffer.from(JSON.stringify(manifest));
  const signature = sign(null, manifestBytes, privateKey);
  const signatureBytes = Buffer.from(JSON.stringify({
    schemaVersion: 1,
    algorithm: 'Ed25519',
    keyId: 'brightdesk-test-release',
    signature: signature.toString('base64')
  }));
  const metadataDirectory = path.join(releaseRoot, 'build-metadata');
  await fs.mkdir(metadataDirectory);
  const manifestPath = path.join(metadataDirectory, 'brightdesk-release-manifest.json');
  const signaturePath = path.join(metadataDirectory, 'brightdesk-release-manifest.json.sig');
  await fs.writeFile(manifestPath, manifestBytes);
  await fs.writeFile(signaturePath, signatureBytes);

  return {
    root,
    releaseRoot,
    manifestPath,
    signaturePath,
    trustedKeys: {
      'brightdesk-test-release': publicKey.export({ type: 'spki', format: 'pem' })
    }
  };
}

test('verifies the final signed release against all 66 actual installer files', async t => {
  const fixture = await signedBundle(t);
  const result = await verifyReleaseSignatureConsumer({
    manifestPath: fixture.manifestPath,
    signaturePath: fixture.signaturePath,
    releaseRoot: fixture.releaseRoot,
    trustedKeys: fixture.trustedKeys
  });
  assert.equal(result.valid, true);
  assert.equal(result.repositoryCount, 11);
  assert.equal(result.artifactCount, 66);
  assert.equal(result.releaseVersion, '0.1.0');
  assert.equal(result.checksumEntries, 68);
  const checksumFile = await fs.readFile(path.join(fixture.releaseRoot, 'build-metadata', 'SHA256SUMS.txt'), 'utf8');
  const checksumLines = checksumFile.trim().split('\n');
  assert.equal(checksumLines.length, 68);
  assert.ok(checksumLines.some(line => line.endsWith('  brightdesk-release-manifest.json')));
  assert.ok(checksumLines.some(line => line.endsWith('  brightdesk-release-manifest.json.sig')));
});

test('fails closed when the Suite has no owner-approved public key', async t => {
  const fixture = await signedBundle(t);
  await assert.rejects(
    verifyReleaseSignatureConsumer({
      manifestPath: fixture.manifestPath,
      signaturePath: fixture.signaturePath,
      releaseRoot: fixture.releaseRoot,
      trustedKeys: {}
    }),
    /no owner-approved public key/i
  );
});

test('rejects a changed installer after the manifest has been signed', async t => {
  const fixture = await signedBundle(t);
  const target = RELEASE_TARGETS[1];
  const artifact = RELEASE_ARTIFACTS[0];
  const filename = target.name + '-' + artifact.platform + '-' + artifact.format + artifact.extension;
  const filePath = path.join(fixture.releaseRoot, artifact.directory, target.id, filename);
  await fs.writeFile(filePath, 'changed installer');

  await assert.rejects(
    verifyReleaseSignatureConsumer({
      manifestPath: fixture.manifestPath,
      signaturePath: fixture.signaturePath,
      releaseRoot: fixture.releaseRoot,
      trustedKeys: fixture.trustedKeys
    }),
    /size does not match|SHA-256 does not match/i
  );
});

test('rejects duplicated installer filenames in the final release bundle', async t => {
  const fixture = await signedBundle(t);
  const target = RELEASE_TARGETS[2];
  const artifact = RELEASE_ARTIFACTS[1];
  const filename = target.name + '-' + artifact.platform + '-' + artifact.format + artifact.extension;
  const source = path.join(fixture.releaseRoot, artifact.directory, target.id, filename);
  const duplicateDirectory = path.join(fixture.releaseRoot, 'duplicate');
  await fs.mkdir(duplicateDirectory);
  await fs.copyFile(source, path.join(duplicateDirectory, filename));

  await assert.rejects(
    verifyReleaseSignatureConsumer({
      manifestPath: fixture.manifestPath,
      signaturePath: fixture.signaturePath,
      releaseRoot: fixture.releaseRoot,
      trustedKeys: fixture.trustedKeys
    }),
    /exactly one copy/i
  );
});

test('rejects a manifest version that does not match the Suite source version', async t => {
  const fixture = await signedBundle(t);
  await assert.rejects(
    verifyReleaseSignatureConsumer({
      manifestPath: fixture.manifestPath,
      signaturePath: fixture.signaturePath,
      releaseRoot: fixture.releaseRoot,
      trustedKeys: fixture.trustedKeys,
      installedVersion: '0.2.0'
    }),
    /does not match the Suite source version/i
  );
});

test('mints an installation token for only the private Release Tools repository with contents:read', async () => {
  const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const privateKeyPem = privateKey.export({ type: 'pkcs8', format: 'pem' });
  const calls = [];

  const fetchImpl = async (url, options) => {
    calls.push({ url: String(url), options });
    if (String(url) === 'https://api.github.com/repos/conz20/Brightdesk-Release-Tools') {
      return new Response(JSON.stringify({
        id: 123456,
        full_name: 'conz20/Brightdesk-Release-Tools'
      }), { status: 200 });
    }
    if (String(url) === 'https://api.github.com/repos/conz20/Brightdesk-Release-Tools/installation') {
      return new Response(JSON.stringify({
        id: 789,
        permissions: { contents: 'read' }
      }), { status: 200 });
    }
    if (String(url) === 'https://api.github.com/app/installations/789/access_tokens') {
      assert.equal(options.method, 'POST');
      assert.deepEqual(JSON.parse(options.body), {
        repository_ids: [123456],
        permissions: { contents: 'read' }
      });
      return new Response(JSON.stringify({
        token: 'ghs_test_read_only_installation_token_value',
        expires_at: '2026-12-12T01:00:00Z',
        permissions: { contents: 'read' }
      }), { status: 201 });
    }
    throw new Error('Unexpected GitHub API request: ' + url);
  };

  const result = await createReleaseToolsInstallationToken({
    appId: '123456',
    privateKeyPem,
    fetchImpl,
    now: Date.parse('2026-12-12T00:00:00Z')
  });

  assert.equal(result.repository, 'conz20/Brightdesk-Release-Tools');
  assert.equal(result.permission, 'contents:read');
  assert.equal(result.token, 'ghs_test_read_only_installation_token_value');
  assert.equal(calls.length, 3);

  for (const call of calls) {
    assert.equal(call.options.headers.Authorization.startsWith('Bearer '), true);
  }
  const jwt = calls[0].options.headers.Authorization.slice('Bearer '.length);
  const jwtParts = jwt.split('.');
  assert.equal(jwtParts.length, 3);
  const claims = JSON.parse(Buffer.from(jwtParts[1], 'base64url').toString('utf8'));
  assert.equal(claims.iss, '123456');
  assert.ok(claims.exp - claims.iat <= 8 * 60);
});

test('rejects a token response with broader permissions than contents:read', async () => {
  const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const privateKeyPem = privateKey.export({ type: 'pkcs8', format: 'pem' });
  const fetchImpl = async url => {
    if (String(url).endsWith('/repos/conz20/Brightdesk-Release-Tools')) {
      return new Response(JSON.stringify({ id: 123456, full_name: 'conz20/Brightdesk-Release-Tools' }), { status: 200 });
    }
    if (String(url).endsWith('/installation')) {
      return new Response(JSON.stringify({ id: 789, permissions: { contents: 'write' } }), { status: 200 });
    }
    return new Response(JSON.stringify({
      token: 'ghs_test_broader_token_that_must_be_rejected',
      expires_at: '2026-12-12T01:00:00Z',
      permissions: { contents: 'write' }
    }), { status: 201 });
  };

  await assert.rejects(
    createReleaseToolsInstallationToken({
      appId: '123456',
      privateKeyPem,
      fetchImpl,
      now: Date.parse('2026-12-12T00:00:00Z')
    }),
    /read-only Release Tools token/i
  );
});
