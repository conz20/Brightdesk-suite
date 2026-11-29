'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const products = [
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
const architectures = ['darwin-arm64', 'darwin-x64'];

test('nested product native binaries are ignored and not stored in Suite snapshots', () => {
  for (const product of products) {
    for (const architecture of architectures) {
      const relativePath = path.posix.join(
        product,
        'native',
        architecture,
        'brightdesk_native.node'
      );

      const absolutePath = path.join(root, ...relativePath.split('/'));
      assert.equal(
        fs.existsSync(absolutePath),
        false,
        relativePath + ' is generated build output and must not be committed'
      );

      const result = spawnSync(
        'git',
        ['check-ignore', '--no-index', '--quiet', '--', relativePath],
        { cwd: root, encoding: 'utf8' }
      );

      assert.equal(
        result.error,
        undefined,
        'git check-ignore must run successfully for ' + relativePath
      );
      assert.equal(
        result.status,
        0,
        relativePath + ' must match a nested native-artifact ignore rule'
      );
    }
  }
});
