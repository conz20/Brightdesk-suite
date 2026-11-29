'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const workflowPath = path.join(__dirname, '..', '.github', 'workflows', 'build-release.yml');
const matrixPath = path.join(__dirname, '..', 'src', 'release', 'build-matrix.js');
const workflow = fs.readFileSync(workflowPath, 'utf8');
const buildMatrix = fs.readFileSync(matrixPath, 'utf8');
const publishJob = workflow.slice(workflow.indexOf('  publish-release:'), workflow.indexOf('  verify-public-release:'));
const verifyJob = workflow.slice(workflow.indexOf('  verify-public-release:'));

const REQUIRED_REPOSITORIES = [
  'Brightdesk-Pages',
  'Brightdesk-Sheets',
  'Brightdesk-Decks',
  'Brightdesk-Notes',
  'Brightdesk-Database',
  'Brightdesk-Forms',
  'Brightdesk-Lists',
  'Brightdesk-Planner',
  'Brightdesk-To-Do',
  'Brightdesk-Workspace'
];

test('release workflow uses only GitHub-hosted runners', () => {
  assert.doesNotMatch(workflow, /self-hosted/i);
  assert.doesNotMatch(buildMatrix, /self-hosted/i);
  assert.match(workflow, /runs-on:\s*\$\{\{\s*matrix\.runner\s*\}\}/);
  assert.match(workflow, /ubuntu-latest/);
  assert.match(buildMatrix, /'windows-latest'/);
  assert.match(buildMatrix, /'macos-latest'/);
  assert.match(buildMatrix, /'ubuntu-latest'/);
});

test('private product source access is read-only and limited to the ten approved repositories', () => {
  assert.match(workflow, /permission-contents:\s*read/);
  assert.match(workflow, /BRIGHTDESK_APP_ID/);
  assert.match(workflow, /BRIGHTDESK_APP_PRIVATE_KEY/);
  for (const repository of REQUIRED_REPOSITORIES) {
    assert.ok(workflow.includes(repository), 'workflow must include ' + repository);
  }
  assert.match(workflow, /persist-credentials:\s*false/);
});

test('installer builds require explicit manual dispatch approval and never auto-publish', () => {
  assert.match(workflow, /workflow_dispatch/);
  assert.match(workflow, /build_installers:[\s\S]*default:\s*false/);
  assert.match(workflow, /publish_release:[\s\S]*default:\s*false/);
  assert.match(workflow, /inputs\.build_installers\s*==\s*true/);
  assert.match(workflow, /inputs\.publish_release\s*==\s*true/);
  assert.match(workflow, /github\.ref\s*==\s*'refs\/heads\/main'/);
  assert.match(workflow, /github\.actor\s*==\s*'conz20'/);
  assert.match(workflow, /releases\/tags/);
  assert.match(workflow, /git\/ref\/tags/);
  assert.match(workflow, /permissions:[\s\S]*contents:\s*write/);
  assert.match(publishJob, /permissions:\s*\n\s*actions:\s*read\s*\n\s*contents:\s*write/);
  assert.match(verifyJob, /permissions:\s*\n\s*actions:\s*read\s*\n\s*contents:\s*read/);
});

test('product source commits are resolved centrally and checked out by exact SHA', () => {
  assert.match(workflow, /resolve-product-build-matrix\.js/);
  assert.match(workflow, /matrix\.sourceCommit/);
  assert.match(workflow, /git -C source rev-parse HEAD/);
  assert.match(workflow, /create-release-manifest\.js/);
  assert.match(workflow, /verify-public-release\.js/);
});

test('release publication is gated behind the complete 66-package collector', () => {
  const workflow = fs.readFileSync(workflowPath, 'utf8');
  assert.match(workflow, /brightdesk-release-manifest\.json/);
  assert.match(workflow, /SHA256SUMS\.txt/);
  assert.match(workflow, /needs:\s*\[[^\]]*collect/);
  assert.match(workflow, /softprops\/action-gh-release/);
  const githubShaExpression = String.fromCharCode(36) + '{{ github.sha }}';
  assert.ok(workflow.includes('target_commitish: ' + githubShaExpression));
  assert.match(workflow, /retention-days:\s*30/);
});
