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

test('all referenced Suite product scripts and workspace styles exist locally', () => {
  const scripts = [...html.matchAll(/<script[^>]+src=["']([^"']+)["']/g)].map(match => match[1]);
  const styles = [...html.matchAll(/<link[^>]+href=["']([^"']+\.css)["']/g)].map(match => match[1]);
  for (const file of scripts) assert.ok(fs.existsSync(path.join(root, 'src', file)), 'script exists: ' + file);
  for (const file of styles) assert.ok(fs.existsSync(path.join(root, 'src', file)), 'stylesheet exists: ' + file);
});

test('Decks slide objects are rendered in the workspace and in the integrated slideshow', () => {
  for (const symbol of [
    'slideShapesRenderer.renderSlideShapes',
    'renderSlideObjectControls', 'updateSelectedSlideShape',
    'insertSlideConnector', 'ungroupSelectedSlideObjects',
    'addSlideLayoutSelect', 'addSlideFontFamilySelect'
  ]) assert.ok(app.includes(symbol), symbol + ' is connected');
  assert.match(app, /function presentSlides\(\)[\s\S]*?slideShapesRenderer\.renderSlideShapes/);
});

test('product-specific layout, geometry and labels are included in the Suite', () => {
  for (const file of ['pages-workspace.css', 'sheets-workspace.css', 'decks-workspace.css']) {
    assert.ok(html.includes(file), file + ' stylesheet is linked');
    assert.ok(fs.existsSync(path.join(root, 'src', file)), file + ' exists');
  }
  const geometry = read('src/vendor/brightdesk-common-libs/shape-geometry.js');
  const i18n = read('src/i18n.js');
  assert.match(geometry, /createShapePath/);
  for (const key of ['slides.shapeControls', 'slides.connector', 'slides.speakerNotes', 'slides.layout']) {
    assert.ok(i18n.includes(key), key + ' has an English fallback');
  }
});

test('integrated renderer and language fallback files remain syntactically valid', () => {
  assert.doesNotThrow(() => new Function(app));
  assert.doesNotThrow(() => new Function(read('src/i18n.js')));
});

 
test('Notes notebook and page navigation are integrated with local storage migration', () => {
  for (const id of [
    'notes-notebook-select', 'notes-add-notebook', 'notes-add-page',
    'notes-add-subpage', 'notes-delete-page', 'notes-page-tree',
    'notes-page-search', 'notes-page-title', 'notes-editor'
  ]) assert.ok(html.includes('id="' + id + '"'), id + ' markup');
  for (const symbol of [
    'BrightdeskNotesWorkspace', 'notesWorkspace.buildPageTree',
    'normalizeNotesDocument', 'createNotesNotebook', 'createNotesPage',
    'deleteActiveNotesPage', 'updateActiveNotesPageText'
  ]) assert.ok(app.includes(symbol), symbol + ' is wired into the Notes workspace');
  assert.match(app, /function activeNotesNotebook\(doc = activeDoc\(\)\) \{[\s\S]*?return notebooks\.find/);
  for (const symbol of [
    'normalizeNotesDocument', 'createNotesNotebook', 'createNotesPage',
    'deleteActiveNotesPage', 'updateActiveNotesPageText'
  ]) assert.ok(app.includes(symbol), symbol + ' is wired into the Notes workspace');
  assert.ok(html.includes('notes-workspace.css'), 'Notes workspace stylesheet is linked');
  assert.ok(fs.existsSync(path.join(root, 'src', 'notes-workspace.css')), 'Notes workspace stylesheet exists');
});

 
test('To Do font-family preferences are rendered, applied and persisted locally', () => {
  assert.ok(html.includes('id="todo-font-family"'), 'font selector markup');
  for (const symbol of [
    'BrightdeskTodoTypography', 'setupTodoFontSelector',
    'todoTypography.setTodoFontFamily', 'todoTypography.getTodoFontFamily',
    'todoTypography.fontFamilyStack'
  ]) assert.ok(app.includes(symbol), symbol + ' is wired into app.js');
  assert.ok(read('src/styles.css').includes('.todo-font-setting'), 'font selector styling exists');
});


test('Forms, Planner, Database and Workspace saved font preferences are connected to their product records', () => {
  const assertions = [
    ['forms-font-family', 'BrightdeskFormsTypography', 'formsTypography.setFormFontFamily', 'formsTypography.fontFamilyStack'],
    ['planner-font-family', 'BrightdeskPlannerTypography', 'typography.setPlanFontFamily', 'typography.fontFamilyStack'],
    ['database-font-family', 'BrightdeskDatabaseTypography', 'typography.setDatabaseFontFamily', 'typography.fontFamilyStack'],
    ['workspace-font-family', 'BrightdeskWorkspaceTypography', 'typography.setPageFontFamily', 'typography.fontFamilyStack']
  ];
  const sourceByPath = {
    'forms-font-family': read('src/forms-workspace.js'),
    'planner-font-family': read('src/planner-workspace.js'),
    'database-font-family': read('src/database-workspace.js'),
    'workspace-font-family': read('src/workspace-editor.js')
  };
  for (const [id, helper, setter, stack] of assertions) {
    assert.ok(html.includes('id="' + id + '"'), id + ' selector markup');
    const source = sourceByPath[id];
    assert.ok(source.includes(helper), helper + ' loaded');
    assert.ok(source.includes(setter), setter + ' persists selection');
    assert.ok(source.includes(stack), stack + ' applies the selection');
  }
  const styles = read('src/styles.css');
  for (const selector of ['.forms-font-setting', '.planner-font-setting', '.database-font-setting', '.workspace-font-setting']) {
    assert.ok(styles.includes(selector), selector + ' has styling');
  }
});
