'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const html = read('src/index.html');
const app = read('src/app.js');

test('the Suite loads Pages, Sheets and Decks modules before the application shell', () => {
  const modules = [
    'vendor/brightdesk-common-libs/json-storage.js',
    'page-pagination.js', 'pages-style-sets.js', 'pages-references.js',
    'pages-read-aloud.js', 'pages-theme.js', 'text-search.js',
    'pages-ribbon-controls.js', 'formula-library.js', 'workbook-model.js',
    'sheet-navigation.js', 'sheet-history.js', 'cell-formatting.js',
    'sheet-clipboard.js', 'sheet-range.js', 'sheet-data-tools.js',
    'sheet-tables.js', 'sheet-fill.js', 'vendor/brightdesk-common-libs/shape-geometry.js',
    'slide-object-transform-service.js', 'slide-shapes-renderer.js',
    'slide-objects-service.js', 'vendor/deckcraft/easing.js',
    'slides-service.js', 'slide-typography.js'
  ];
  const appScript = html.indexOf('src="app.js"');
  for (const module of modules) {
    const position = html.indexOf('src="' + module + '"');
    assert.ok(position >= 0, module + ' is loaded');
    assert.ok(position < appScript, module + ' loads before app.js');
    assert.ok(fs.existsSync(path.join(root, 'src', module)), module + ' exists locally');
  }
});

test('Pages editor controls are present and connected to application behaviour', () => {
  for (const id of [
    'pages-file-button', 'pages-file-backstage', 'pages-file-back',
    'pages-ribbon-toggle', 'pages-navigation-pane', 'pages-outline',
    'pages-find-toggle', 'pages-find-panel', 'pages-find-query',
    'pages-replace-query', 'pages-find-next', 'pages-replace-one',
    'pages-replace-all', 'pages-ruler-wrap'
  ]) assert.ok(html.includes('id="' + id + '"'), id + ' markup');
  for (const symbol of [
    'BrightdeskPagesStyleSets', 'BrightdeskPagesReferences',
    'BrightdeskPagesReadAloud', 'BrightdeskPagesTheme',
    'BrightdeskTextSearch', 'BrightdeskPagesRibbonControls',
    'refreshPagesOutline', 'findNextPagesMatch',
    'replaceCurrentPagesMatch', 'replaceAllPagesMatches',
    'openPagesBackstage', 'closePagesBackstage',
    'updatePagesRuler', 'paginatePagesDocument'
  ]) assert.ok(app.includes(symbol), symbol + ' is wired into app.js');
});

test('Sheets exposes the formula bar, worksheet tabs and selection status', () => {
  for (const id of [
    'sheet-formula-bar', 'sheet-name-box', 'formula-input',
    'sheet-tabs', 'sheet-status-bar', 'sheet-status-selection',
    'sheet-status-size'
  ]) assert.ok(html.includes('id="' + id + '"'), id + ' markup');
  for (const symbol of [
    'BrightdeskWorkbookModel', 'BrightdeskSheetNavigation',
    'BrightdeskSheetHistory', 'BrightdeskCellFormatting',
    'BrightdeskSheetClipboard', 'BrightdeskSheetRange',
    'BrightdeskSheetDataTools', 'BrightdeskSheetTables',
    'BrightdeskSheetFill', 'selectedRangeStatus',
    'createStructuredTable', 'fillSelectedRangeDown'
  ]) assert.ok(app.includes(symbol), symbol + ' is wired into app.js');
});

test('Decks exposes its slide object and shape-editing services', () => {
  for (const symbol of [
    'BrightdeskSlideTypography', 'BrightdeskSlidesService',
    'BrightdeskSlideObjectsService', 'BrightdeskSlideShapesRenderer',
    'selectedSlideObject', 'insertSlideShape',
    'groupSelectedSlideObjects', 'renderSlideObjectControls'
  ]) assert.ok(app.includes(symbol), symbol + ' is wired into app.js');
});
