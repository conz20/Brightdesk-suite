#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { PRODUCT_SOURCE_FOLDERS } = require('../src/product-source');

const root = path.resolve(__dirname, '..');
const PRODUCT_WORKSPACE_FOLDERS = Object.freeze({
  pages: 'pages',
  sheets: 'sheets',
  slides: 'decks',
  notes: 'notes',
  database: 'database',
  forms: 'forms',
  lists: 'lists',
  planner: 'planner',
  todo: 'todo',
  loop: 'workspace'
});
const requiredFiles = ['index.html', 'app.js', 'main.js', 'preload.js', 'file-service.js'];

function verifyProductSource(productId, folder, rootDirectory = root) {
  const sourceRoot = path.join(rootDirectory, folder, 'src');
  const missing = requiredFiles
    .map(file => path.join(sourceRoot, file))
    .filter(file => !fs.existsSync(file));
  const hasStyles = fs.existsSync(sourceRoot) &&
    fs.readdirSync(sourceRoot, { withFileTypes: true })
      .some(entry => entry.isFile() && entry.name.endsWith('.css'));
  if (!hasStyles) missing.push(path.join(sourceRoot, '*.css'));

  const htmlPath = path.join(sourceRoot, 'index.html');
  if (fs.existsSync(htmlPath)) {
    const html = fs.readFileSync(htmlPath, 'utf8');
    const references = [...html.matchAll(/(?:src|href)=["']([^"']+)["']/gi)]
      .map(match => match[1])
      .filter(reference => !/^(?:https?:|data:|#|mailto:|javascript:)/i.test(reference));
    for (const reference of references) {
      const cleanReference = decodeURIComponent(reference.split(/[?#]/, 1)[0]);
      const assetPath = path.resolve(sourceRoot, cleanReference);
      if (!assetPath.startsWith(sourceRoot + path.sep)) {
        missing.push(`unsafe renderer asset reference: ${reference}`);
      } else if (!fs.existsSync(assetPath)) {
        missing.push(`missing renderer asset: ${reference}`);
      }
    }
  }

  if (productId === 'slides') {
    for (const file of ['presenter.html', 'audience.html', 'presenter-preload.js', 'audience-preload.js']) {
      const fullPath = path.join(sourceRoot, file);
      if (!fs.existsSync(fullPath)) missing.push(fullPath);
    }
  }
  if (productId === 'pages') {
    for (const file of ['docx-package-store.js', 'docx-edit-map.js', 'recovery-service.js', 'speech-permissions.js']) {
      const fullPath = path.join(sourceRoot, file);
      if (!fs.existsSync(fullPath)) missing.push(fullPath);
    }
  }
  return { productId, sourceRoot, ok: missing.length === 0, missing };
}

function verifyProductWorkspace(productId, productFolder, rootDirectory = root) {
  const workspace = PRODUCT_WORKSPACE_FOLDERS[productId];
  const missing = [];
  if (!workspace) return { productId, workspace: null, ok: false, missing: ['no npm workspace mapping'] };

  const workspaceRoot = path.join(rootDirectory, 'apps', workspace);
  for (const file of ['package.json', 'vite.config.js', 'index.html', 'style.css']) {
    const fullPath = path.join(workspaceRoot, file);
    if (!fs.existsSync(fullPath)) missing.push(fullPath);
  }
  const packagePath = path.join(workspaceRoot, 'package.json');
  if (fs.existsSync(packagePath)) {
    const manifest = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
    if (manifest.name !== `@brightdesk/${workspace}`) missing.push(`incorrect npm workspace name: ${manifest.name}`);
    if (manifest.scripts?.build !== 'vite build') missing.push('workspace build script is not vite build');
  }
  const vitePath = path.join(workspaceRoot, 'vite.config.js');
  if (fs.existsSync(vitePath)) {
    const viteConfig = fs.readFileSync(vitePath, 'utf8');
    if (!viteConfig.includes(`createProductViteConfig('${productFolder}')`)) {
      missing.push(`Vite workspace is not connected to ${productFolder}`);
    }
  }
  return { productId, workspace, ok: missing.length === 0, missing };
}

function verifyAllProductSources(rootDirectory = root) {
  const results = Object.entries(PRODUCT_SOURCE_FOLDERS)
    .map(([productId, folder]) => verifyProductSource(productId, folder, rootDirectory));
  const workspaceResults = Object.entries(PRODUCT_SOURCE_FOLDERS)
    .map(([productId, folder]) => verifyProductWorkspace(productId, folder, rootDirectory));
  const failures = [...results, ...workspaceResults].filter(result => !result.ok);
  if (failures.length) {
    const details = failures.map(result => `${result.productId}: ${result.missing.join(', ')}`).join('\n');
    throw new Error('One or more Brightdesk product sources are missing or incomplete. Initialise the ten Git submodules before building.\n' + details);
  }
  return { sources: results, workspaces: workspaceResults };
}

if (require.main === module) {
  try {
    const results = verifyAllProductSources();
    for (const result of results.sources) console.log(`Verified source ${result.productId}: ${result.sourceRoot}`);
    for (const result of results.workspaces) console.log(`Verified npm workspace ${result.productId}: apps/${result.workspace}`);
    console.log(`Verified all ${results.sources.length} product sources and workspaces.`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = { verifyProductSource, verifyProductWorkspace, verifyAllProductSources };
