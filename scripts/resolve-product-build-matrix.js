'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { PRODUCT_REPOSITORIES } = require('../src/product-release-manifest');
const { createReleaseBuildMatrices } = require('../src/release/build-matrix');

const API_BASE = 'https://api.github.com';
const API_VERSION = '2022-11-28';

function parseRustToolchainVersion(content, projectName) {
  if (typeof content !== 'string') {
    throw new Error(projectName + ' requires a committed rust-toolchain.toml file.');
  }
  const match = content.match(/^\s*channel\s*=\s*"(\d+\.\d+\.\d+)"\s*$/m);
  if (!match) {
    throw new Error(projectName + ' rust-toolchain.toml must pin an exact stable Rust version.');
  }
  return match[1];
}

function decodeGitHubContent(payload, label) {
  if (!payload || payload.type !== 'file' || payload.encoding !== 'base64' || typeof payload.content !== 'string') {
    throw new Error('GitHub did not return a base64 file for ' + label + '.');
  }
  return Buffer.from(payload.content.replace(/\s+/g, ''), 'base64').toString('utf8');
}

function createGitHubReader(token, fetchImpl = fetch) {
  if (typeof token !== 'string' || token.trim() === '') {
    throw new Error('A short-lived, read-only GitHub App token is required to resolve the product source commits.');
  }

  async function getJson(url, label) {
    const response = await fetchImpl(url, {
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: 'Bearer ' + token,
        'X-GitHub-Api-Version': API_VERSION
      }
    });
    if (!response.ok) {
      throw new Error('GitHub could not read ' + label + ' (HTTP ' + response.status + '). Check the Brightdesk App repository access.');
    }
    return response.json();
  }

  async function getTextFile(repository, filePath, ref, label) {
    const url = API_BASE + '/repos/' + repository + '/contents/' + filePath
      + '?ref=' + encodeURIComponent(ref);
    const payload = await getJson(url, label);
    return decodeGitHubContent(payload, label);
  }

  return { getJson, getTextFile };
}

async function resolveProductSources({ owner, token, fetchImpl = fetch }) {
  const reader = createGitHubReader(token, fetchImpl);
  const sources = [];

  for (const [productId, repositoryName] of Object.entries(PRODUCT_REPOSITORIES)) {
    const repository = owner + '/' + repositoryName;
    const metadata = await reader.getJson(API_BASE + '/repos/' + repository, repository + ' metadata');
    if (metadata.archived === true || typeof metadata.default_branch !== 'string') {
      throw new Error(repository + ' is archived or has no default branch.');
    }

    const commit = await reader.getJson(
      API_BASE + '/repos/' + repository + '/commits/' + encodeURIComponent(metadata.default_branch),
      repository + ' default-branch commit'
    );
    if (typeof commit.sha !== 'string' || !/^[a-f0-9]{40}$/i.test(commit.sha)) {
      throw new Error(repository + ' did not return an exact source commit SHA.');
    }

    const packageContents = await reader.getJson(
      API_BASE + '/repos/' + repository + '/contents/package.json?ref=' + encodeURIComponent(commit.sha),
      repository + ' package.json'
    );
    let packageJson;
    try {
      packageJson = JSON.parse(decodeGitHubContent(packageContents, repository + '/package.json'));
    } catch (error) {
      throw new Error(repository + ' has an invalid package.json: ' + error.message);
    }

    let rustVersion = null;
    if (typeof packageJson.scripts?.['native:build'] === 'string') {
      const rustToolchain = await reader.getTextFile(
        repository,
        'rust-toolchain.toml',
        commit.sha,
        repository + '/rust-toolchain.toml'
      );
      rustVersion = parseRustToolchainVersion(rustToolchain, repository);
    }

    sources.push({
      productId,
      sourceRepository: repository,
      sourceCommit: commit.sha,
      defaultBranch: metadata.default_branch,
      packageJson,
      rustVersion
    });
  }

  return sources;
}

async function main() {
  const owner = process.env.BRIGHTDESK_GITHUB_OWNER || 'conz20';
  const token = process.env.BRIGHTDESK_GITHUB_TOKEN;
  const suiteCommit = process.env.BRIGHTDESK_SUITE_COMMIT;
  const root = path.resolve(__dirname, '..');
  const suitePackageJson = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const suiteRustVersion = typeof suitePackageJson.scripts?.['native:build'] === 'string'
    ? parseRustToolchainVersion(fs.readFileSync(path.join(root, 'rust-toolchain.toml'), 'utf8'), owner + '/Brightdesk-suite')
    : null;

  const productSources = await resolveProductSources({ owner, token });
  const result = createReleaseBuildMatrices({
    owner,
    suiteCommit,
    suitePackageJson,
    suiteRustVersion,
    productSources
  });

  for (const source of productSources) {
    process.stdout.write('::add-mask::' + source.sourceCommit + '\n');
  }

  const outputs = {
    version: result.version,
    projects: JSON.stringify(result.projects),
    builds: JSON.stringify(result.builds)
  };
  if (process.env.GITHUB_OUTPUT) {
    fs.appendFileSync(process.env.GITHUB_OUTPUT, Object.entries(outputs)
      .map(([key, value]) => key + '=' + value)
      .join('\n') + '\n');
  }

  const summary = [
    '## Brightdesk release source matrix',
    '',
    '- Release version: ' + result.version,
    '- Exact source repositories resolved: ' + result.projects.length,
    '- Platform build jobs prepared: ' + result.builds.length,
    '- Platforms: Windows, macOS and Linux',
    '- Product source commits are pinned once and reused across all three platform builds.',
    '- Private source commit IDs are masked in workflow logs.'
  ].join('\n') + '\n';
  if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
  } else {
    process.stdout.write(summary);
  }
}

if (require.main === module) {
  main().catch(error => {
    const message = error instanceof Error ? error.message : 'Unknown source-resolution error.';
    process.stderr.write('::error title=Brightdesk release source resolution failed::' + message + '\n');
    process.exitCode = 1;
  });
}

module.exports = {
  parseRustToolchainVersion,
  decodeGitHubContent,
  createGitHubReader,
  resolveProductSources
};
