'use strict';

const fs = require('node:fs');
const path = require('node:path');

const PRODUCT_SOURCE_FOLDERS = Object.freeze({
  pages: '01-Brightdesk-Pages',
  sheets: '02-Brightdesk-Sheets',
  slides: '03-Brightdesk-Decks',
  notes: '04-Brightdesk-Notes',
  database: '05-Brightdesk-Database',
  forms: '06-Brightdesk-Forms',
  lists: '07-Brightdesk-Lists',
  planner: '08-Brightdesk-Planner',
  todo: '09-Brightdesk-To-Do',
  loop: '10-Brightdesk-Workspace'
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
