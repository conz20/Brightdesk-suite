'use strict';

const {
  createPrivateKey,
  sign
} = require('node:crypto');
const fs = require('node:fs/promises');

const API_ROOT = 'https://api.github.com';
const RELEASE_TOOLS_REPOSITORY = 'conz20/Brightdesk-Release-Tools';
const API_VERSION = '2022-11-28';

function encodeBase64Url(value) {
  return Buffer.from(value).toString('base64url');
}

function createAppJwt({ appId, privateKeyPem, now = Date.now() } = {}) {
  if (typeof appId !== 'string' || !/^\d{1,20}$/.test(appId)) {
    throw new TypeError('A valid Brightdesk Release Tools GitHub App ID is required.');
  }
  if (typeof privateKeyPem !== 'string' || privateKeyPem.length === 0 || privateKeyPem.length > 16_384) {
    throw new TypeError('The Brightdesk Release Tools GitHub App private key is missing or too large.');
  }

  let privateKey;
  try {
    privateKey = createPrivateKey(privateKeyPem);
  } catch {
    throw new TypeError('The Brightdesk Release Tools GitHub App private key could not be read.');
  }
  if (privateKey.asymmetricKeyType !== 'rsa'
    || (privateKey.asymmetricKeyDetails?.modulusLength || 0) < 2048) {
    throw new TypeError('The Brightdesk Release Tools GitHub App key must be RSA with at least 2048 bits.');
  }

  const issuedAt = Math.floor(now / 1000) - 60;
  const expiresAt = issuedAt + 8 * 60;
  const header = encodeBase64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const payload = encodeBase64Url(JSON.stringify({
    iat: issuedAt,
    exp: expiresAt,
    iss: appId
  }));
  const unsigned = header + '.' + payload;
  const signature = sign('RSA-SHA256', Buffer.from(unsigned), privateKey).toString('base64url');
  return unsigned + '.' + signature;
}

async function githubRequest(fetchImpl, url, { jwt, method = 'GET', body } = {}) {
  const response = await fetchImpl(url, {
    method,
    redirect: 'error',
    cache: 'no-store',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: 'Bearer ' + jwt,
      'X-GitHub-Api-Version': API_VERSION,
      'User-Agent': 'Brightdesk-Release-Tools-Collector',
      ...(body ? { 'Content-Type': 'application/json' } : {})
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(15_000)
  });

  if (!response.ok) {
    throw new Error('GitHub could not grant the narrowly scoped Release Tools repository token (HTTP ' + response.status + ').');
  }
  try {
    return await response.json();
  } catch {
    throw new Error('GitHub returned an invalid response while creating the Release Tools repository token.');
  }
}

async function createReleaseToolsInstallationToken({
  appId,
  privateKeyPem,
  fetchImpl = globalThis.fetch,
  now = Date.now()
} = {}) {
  if (typeof fetchImpl !== 'function') {
    throw new TypeError('A GitHub API fetch implementation is required.');
  }

  const jwt = createAppJwt({ appId, privateKeyPem, now });
  const repositoryUrl = API_ROOT + '/repos/' + RELEASE_TOOLS_REPOSITORY;
  const installationUrl = repositoryUrl + '/installation';

  const [repository, installation] = await Promise.all([
    githubRequest(fetchImpl, repositoryUrl, { jwt }),
    githubRequest(fetchImpl, installationUrl, { jwt })
  ]);

  if (!repository || !Number.isSafeInteger(repository.id) || repository.full_name !== RELEASE_TOOLS_REPOSITORY) {
    throw new Error('The approved Release Tools repository identity could not be confirmed.');
  }
  if (!installation || !Number.isSafeInteger(installation.id)
    || !installation.permissions
    || !['read', 'write'].includes(installation.permissions.contents)) {
    throw new Error('The GitHub App is not installed with Contents access to the approved Release Tools repository.');
  }

  const tokenResponse = await githubRequest(
    fetchImpl,
    API_ROOT + '/app/installations/' + installation.id + '/access_tokens',
    {
      jwt,
      method: 'POST',
      body: {
        repository_ids: [repository.id],
        permissions: { contents: 'read' }
      }
    }
  );

  if (!tokenResponse || typeof tokenResponse.token !== 'string'
    || tokenResponse.token.length < 20
    || tokenResponse.permissions?.contents !== 'read'
    || typeof tokenResponse.expires_at !== 'string'
    || !Number.isFinite(Date.parse(tokenResponse.expires_at))) {
    throw new Error('GitHub did not return the expected short-lived read-only Release Tools token.');
  }

  return Object.freeze({
    token: tokenResponse.token,
    expiresAt: tokenResponse.expires_at,
    repository: RELEASE_TOOLS_REPOSITORY,
    permission: 'contents:read'
  });
}

async function writeActionOutput({ token, outputPath } = {}) {
  if (typeof token !== 'string' || token.length < 20) {
    throw new TypeError('A valid short-lived GitHub App token is required.');
  }
  if (typeof outputPath !== 'string' || outputPath.length === 0) {
    throw new TypeError('GitHub Actions output file is not available.');
  }

  // Mask the runtime token before it is written to a step output.
  process.stdout.write('::add-mask::' + token + '\n');
  await fs.appendFile(outputPath, 'token=' + token + '\n', { encoding: 'utf8', mode: 0o600 });
}

async function main() {
  const appId = process.env.BRIGHTDESK_RELEASE_TOOLS_APP_ID;
  const privateKeyPem = process.env.BRIGHTDESK_RELEASE_TOOLS_APP_PRIVATE_KEY;
  const outputPath = process.env.GITHUB_OUTPUT;
  if (!appId || !privateKeyPem || !outputPath) {
    throw new Error('The protected Brightdesk Release Tools App ID, App private key and GitHub Actions output file are required.');
  }
  const result = await createReleaseToolsInstallationToken({ appId, privateKeyPem });
  await writeActionOutput({ token: result.token, outputPath });
  process.stdout.write('Created a short-lived Release Tools token scoped to contents:read for the Release Tools repository only.\n');
}

if (require.main === module) {
  main().catch(error => {
    process.stderr.write('Release Tools GitHub App token setup failed: ' + (error.message || 'unknown error') + '\n');
    process.exitCode = 1;
  });
}

module.exports = {
  API_ROOT,
  RELEASE_TOOLS_REPOSITORY,
  createAppJwt,
  createReleaseToolsInstallationToken,
  writeActionOutput
};
