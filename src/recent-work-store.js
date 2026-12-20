'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');

// Each Brightdesk program keeps its own short list of changed work: titles and times, on this computer.
// The Suite only reads those lists.
const FOLDER = 'Brightdesk Recent Work';
const MAX_SHOWN = 12;

async function readProgramList(folder, productId) {
  try {
    const { work } = JSON.parse(await fs.readFile(path.join(folder, `${productId}.json`), 'utf8'));
    return work
      .filter(item => typeof item?.id === 'string' && typeof item.title === 'string' && Number.isFinite(item.changedAt))
      .map(({ id, title, changedAt }) => ({ productId, id, title, changedAt }));
  } catch (error) {
    // No list yet is normal. One damaged list must not hide the others.
    if (error.code !== 'ENOENT') console.warn(`The recent work of ${productId} could not be read.`, error);
    return [];
  }
}

async function readRecentWork(appData, productIds) {
  const lists = await Promise.all(productIds.map(id => readProgramList(path.join(appData, FOLDER), id)));
  return lists.flat().sort((left, right) => right.changedAt - left.changedAt).slice(0, MAX_SHOWN);
}

module.exports = { FOLDER, MAX_SHOWN, readRecentWork };
