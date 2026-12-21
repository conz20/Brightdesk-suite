#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { PRODUCT_SOURCE_FOLDERS, PRODUCT_RENDERER_EXTRA_FOLDERS } = require('../src/product-source');

const root = path.resolve(__dirname, '..');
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
    const allowedRoots = [sourceRoot, ...(PRODUCT_RENDERER_EXTRA_FOLDERS[productId] || [])
      .map(extra => path.join(rootDirectory, folder, extra))];
    for (const reference of references) {
      const cleanReference = decodeURIComponent(reference.split(/[?#]/, 1)[0]);
      const assetPath = path.resolve(sourceRoot, cleanReference);
      if (!allowedRoots.some(allowed => assetPath.startsWith(allowed + path.sep))) {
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

function verifyAllProductSources(rootDirectory = root) {
  const results = Object.entries(PRODUCT_SOURCE_FOLDERS)
    .map(([productId, folder]) => verifyProductSource(productId, folder, rootDirectory));
  const failures = results.filter(result => !result.ok);
  if (failures.length) {
    const details = failures.map(result => `${result.productId}: ${result.missing.join(', ')}`).join('\n');
    throw new Error('One or more Brightdesk product sources are missing or incomplete. Initialise the ten Git submodules before building.\n' + details);
  }
  return results;
}

if (require.main === module) {
  try {
    const results = verifyAllProductSources();
    for (const result of results) console.log(`Verified ${result.productId}: ${result.sourceRoot}`);
    console.log(`Verified all ${results.length} standalone product sources.`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = { verifyProductSource, verifyAllProductSources };
