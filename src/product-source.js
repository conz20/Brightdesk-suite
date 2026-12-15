'use strict';

const fs = require('node:fs');
const path = require('node:path');

const PRODUCT_SOURCE_FOLDERS = Object.freeze({
  pages: 'Brightdesk-Pages',
  sheets: 'Brightdesk-Sheets',
  slides: 'Brightdesk-Decks',
  notes: 'Brightdesk-Notes',
  database: 'Brightdesk-Database',
  forms: 'Brightdesk-Forms',
  lists: 'Brightdesk-Lists',
  planner: 'Brightdesk-Planner',
  todo: 'Brightdesk-To-Do',
  loop: 'Brightdesk-Workspace'
});

function getProductSourceDirectory(applicationId, {
  repositoryRoot = path.resolve(__dirname, '..')
} = {}) {
  const folder = PRODUCT_SOURCE_FOLDERS[applicationId];
  return folder ? path.join(repositoryRoot, folder) : null;
}

function resolveProductRendererPath(applicationId, {
  repositoryRoot = path.resolve(__dirname, '..'),
  srcDirectory = __dirname,
  exists = fs.existsSync
} = {}) {
  const fallback = path.join(srcDirectory, 'index.html');
  const sourceDirectory = getProductSourceDirectory(applicationId, { repositoryRoot });
  if (!sourceDirectory) return fallback;
  const productEntry = path.join(sourceDirectory, 'src', 'index.html');
  return exists(productEntry) ? productEntry : fallback;
}

module.exports = {
  PRODUCT_SOURCE_FOLDERS,
  getProductSourceDirectory,
  resolveProductRendererPath
};
