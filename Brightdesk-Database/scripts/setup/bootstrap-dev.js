'use strict';

const path = require('node:path');
const fs = require('node:fs');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..', '..');
const manifest = require(path.join(root, 'package.json'));
const expectedNode = manifest.engines && manifest.engines.node;
if (process.versions.node !== (expectedNode || '24.22.3')) {
  throw new Error(`Brightdesk requires Node.js ${expectedNode || '24.22.3'} exactly. Found ${process.version}. Install it with scripts/install-node24.sh or scripts/install-node24.ps1, activate it, then retry.`);
}
