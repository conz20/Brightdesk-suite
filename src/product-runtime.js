'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { PRODUCT_SOURCE_FOLDERS, getProductSourceDirectory } = require('./product-source');

function getProductSourceRoot(productId, { repositoryRoot, exists = fs.existsSync } = {}) {
  const productDirectory = getProductSourceDirectory(productId, repositoryRoot ? { repositoryRoot } : undefined);
  if (!productDirectory) return null;
  const sourceRoot = path.join(productDirectory, 'src');
  return exists(sourceRoot) ? sourceRoot : null;
}

function requireProductModule(productId, filename, { repositoryRoot, exists = fs.existsSync, load = require } = {}) {
  const sourceRoot = getProductSourceRoot(productId, { repositoryRoot, exists });
  if (!sourceRoot) throw new Error('The selected Brightdesk product source is not initialised.');
  const target = path.resolve(sourceRoot, filename);
  if (!target.startsWith(sourceRoot + path.sep)) throw new Error('Invalid Brightdesk product module path.');
  if (!exists(target)) throw new Error('The required Brightdesk product module is missing.');
  return load(target);
}

function getProductFileService(productId, fallback, options = {}) {
  if (!PRODUCT_SOURCE_FOLDERS[productId] || !getProductSourceRoot(productId, options)) return fallback;
  return requireProductModule(productId, 'file-service.js', options);
}

function getProductSessionPartition(productId) {
  if (productId === null || productId === undefined) return 'persist:brightdesk-suite';
  if (!PRODUCT_SOURCE_FOLDERS[productId]) throw new Error('Unsupported Brightdesk product session.');
  return `persist:brightdesk-${productId}`;
}

function createDesktopInstallerDownload({ productId, platform, version, owner = 'conz20' } = {}) {
  const slugs = {
    pages: 'Pages',
    sheets: 'Sheets',
    slides: 'Decks',
    notes: 'Notes',
    database: 'Database',
    forms: 'Forms',
    lists: 'Lists',
    planner: 'Planner',
    todo: 'To-Do',
    loop: 'Workspace'
  };
  const slug = slugs[productId];
  if (!slug) throw new Error('Unsupported Brightdesk desktop product.');
  if (!['win32', 'darwin', 'linux'].includes(platform)) {
    throw new Error('Desktop installer downloads are not supported on this platform.');
  }
  if (typeof version !== 'string' || !/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(version)) {
    throw new Error('A valid Suite release version is required.');
  }
  if (typeof owner !== 'string' || !/^[A-Za-z0-9-]+$/.test(owner)) {
    throw new Error('Invalid Brightdesk release owner.');
  }

  const target = platform === 'win32'
    ? { arch: 'x64', extension: 'exe' }
    : platform === 'darwin'
      ? { arch: 'universal', extension: 'dmg' }
      : { arch: 'x86_64', extension: 'AppImage' };
  const fileName = platform === 'linux'
    ? `brightdesk-${slug.toLowerCase()}-${version}-${target.arch}.${target.extension}`
    : `Brightdesk-${slug}-${version}-${target.arch}.${target.extension}`;
  return {
    productId,
    platform,
    version,
    fileName,
    url: `https://github.com/${owner}/Brightdesk-suite/releases/latest/download/${encodeURIComponent(fileName)}`
  };
}

module.exports = {
  getProductSourceRoot,
  requireProductModule,
  getProductFileService,
  getProductSessionPartition,
  createDesktopInstallerDownload
};
