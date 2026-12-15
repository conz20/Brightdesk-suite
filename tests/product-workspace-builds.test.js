'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {
  verifyProductWorkspace
} = require('../scripts/verify-product-sources');

const root = path.resolve(__dirname, '..');
const products = {
  database: 'Brightdesk-Database',
  decks: 'Brightdesk-Decks',
  forms: 'Brightdesk-Forms',
  lists: 'Brightdesk-Lists',
  notes: 'Brightdesk-Notes',
  pages: 'Brightdesk-Pages',
  planner: 'Brightdesk-Planner',
  sheets: 'Brightdesk-Sheets',
  todo: 'Brightdesk-To-Do',
  loop: 'Brightdesk-Workspace'
};

test('the npm monorepo builds all ten customer applications', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const expected = Object.keys(products).map(id => `apps/${products[id].replace(/^Brightdesk-/, '').toLowerCase()}`);
  expected[expected.indexOf('apps/to-do')] = 'apps/todo';
  expected[expected.indexOf('apps/workspace')] = 'apps/workspace';
  const actual = manifest.workspaces.filter(workspace => workspace.startsWith('apps/')).sort();
  assert.deepEqual(actual, expected.sort());

  const lock = JSON.parse(fs.readFileSync(path.join(root, 'package-lock.json'), 'utf8'));
  for (const workspace of actual) {
    const packageEntry = lock.packages[workspace];
    assert.ok(packageEntry, `Missing package-lock entry for ${workspace}`);
    assert.equal(packageEntry.version, '0.1.0');
    const packageName = packageEntry.name;
    assert.ok(packageName, `Missing package name for ${workspace}`);
    const link = packageName.replace('@brightdesk/', 'node_modules/@brightdesk/');
    assert.equal(lock.packages[link]?.resolved, workspace);
    assert.equal(lock.packages[link]?.link, true);
  }
});

test('every app workspace resolves to its matching standalone source folder', () => {
  for (const [id, productFolder] of Object.entries(products)) {
    const workspace = id === 'loop' ? 'workspace' : id;
    const workspaceRoot = path.join(root, 'apps', workspace);
    const packageJson = JSON.parse(fs.readFileSync(path.join(workspaceRoot, 'package.json'), 'utf8'));
    const viteConfig = fs.readFileSync(path.join(workspaceRoot, 'vite.config.js'), 'utf8');
    const fallback = fs.readFileSync(path.join(workspaceRoot, 'index.html'), 'utf8');

    assert.equal(packageJson.name, `@brightdesk/${workspace}`);
    assert.equal(packageJson.version, '0.1.0');
    assert.equal(packageJson.scripts.build, 'vite build');
    assert.ok(viteConfig.includes(`createProductViteConfig('${productFolder}')`));
    assert.ok(fallback.includes(productFolder));
    assert.ok(fallback.includes('git submodule update --init --recursive'));
  }
});

test('product Vite configuration prefers current submodule renderers and writes to app workspace dist', () => {
  const config = fs.readFileSync(path.join(root, 'scripts', 'product-vite-config.mjs'), 'utf8');
  assert.match(config, /fs\.existsSync\(productEntry\)/);
  assert.match(config, /root: sourceRoot/);
  assert.match(config, /const sourceRoot = fs\\.existsSync\\(productEntry\\) \\? productSourceRoot : workspaceRoot/);
  assert.match(config, /outDir: path\.join\(workspaceRoot, 'dist'\)/);
  assert.match(config, /base: '\.\//);
  assert.match(config, /server:/);
});

test('workspace verification rejects a missing product or incorrect Vite mapping', () => {
  const tempRoot = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'brightdesk-workspace-test-'));
  try {
    const workspace = path.join(tempRoot, 'apps', 'pages');
    fs.mkdirSync(workspace, { recursive: true });
    fs.writeFileSync(path.join(workspace, 'package.json'), JSON.stringify({
      name: '@brightdesk/pages',
      scripts: { build: 'vite build' }
    }));
    fs.writeFileSync(path.join(workspace, 'vite.config.js'), "export default {};");
    fs.writeFileSync(path.join(workspace, 'index.html'), '<html></html>');
    fs.writeFileSync(path.join(workspace, 'style.css'), '');
    const result = verifyProductWorkspace('pages', 'Brightdesk-Pages', tempRoot);
    assert.equal(result.ok, false);
    assert.ok(result.missing.some(message => message.includes('not connected')));
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});
