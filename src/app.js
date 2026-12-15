const $ = (id) => document.getElementById(id);
const t = (key) => window.BrightdeskI18n.t(key);
const defaults = {
  pages: { title: 'Untitled document', html: '', styleSet: 'brightdesk', watermark: 'none', pageColor: 'white', pageBorder: 'subtle', importWarnings: [] },
  sheets: { title: 'Untitled spreadsheet', cells: Array.from({ length: 20 }, () => Array(12).fill('')) },
  slides: { title: 'Untitled presentation', slides: [{ title: 'Your presentation title', body: 'Add a subtitle or a few words to introduce your idea.' }], current: 0 },
  notes: { title: 'My notes', text: '', notebooks: [], activeNotebookId: null, activePageId: null },
  todo: { title: 'My tasks', tasks: [] },
  lists: { title: 'My lists', lists: [] },
  forms: { title: 'My forms' },
  planner: { title: 'My plans' },
  database: { title: 'My database' },
  loop: { title: 'My workspace' }
};
const configs = {
  pages: { title: 'Brightdesk Pages', heading: 'Make room for your ideas.', desc: 'Write letters, reports and documents.' },
  sheets: { title: 'Brightdesk Sheets', heading: 'Make numbers make sense.', desc: 'Organise information, use formulas and build tables.' },
  slides: { title: 'Brightdesk Decks', heading: 'Bring your ideas to life.', desc: 'Build a presentation one slide at a time.' },
  notes: { title: 'Brightdesk Notes', heading: 'Catch that thought.', desc: 'Keep quick notes and reminders together.' },
  todo: { title: 'Brightdesk To Do', heading: 'Make time for what matters.', desc: 'Plan your day, keep track of tasks and celebrate what you finish.' },
  lists: { title: 'Brightdesk Lists', heading: 'Track the details that matter.', desc: 'Create structured lists, custom columns and records.' },
  forms: { title: 'Brightdesk Forms', heading: 'Ask. Collect. Understand.', desc: 'Create forms and surveys, then review responses.' },
  planner: { title: 'Brightdesk Planner', heading: 'Turn plans into progress.', desc: 'Organise work into buckets, tasks and priorities.' },
  database: { title: 'Brightdesk Database', heading: 'Give your information structure.', desc: 'Build tables, define fields and manage records on your device.' },
  loop: { title: 'Brightdesk Workspace', heading: 'Bring your work together.', desc: 'Create pages, notes, checklists and project information in one place.' }
};
const genericConfigs = Object.fromEntries((window.BrightdeskAppCatalog || []).filter(item => !['pages','sheets','slides','notes'].includes(item.id)).map(item => [item.id, { title: item.name, heading: item.name, desc: item.description }]));
const fullCatalog = window.BrightdeskAppCatalog || [];
const launchAppId = window.brightdesk.launchAppId || null;
const catalog = fullCatalog;
const { resolveAppSetup, removeAppSelection, setProductVisibility, getNavigationProducts } = window.BrightdeskAppSetupPolicy;
const installableCatalog = catalog.filter(item => item.availability === 'available');
const state = {
  app: launchAppId || 'pages', view: 'workspace', docs: structuredClone(defaults),
  todoView: 'my-day', todoQuery: '',
  selectedCell: { row: 0, col: 0 },
  selectionAnchor: { row: 0, col: 0 },
  selectedRange: { top: 0, left: 0, bottom: 0, right: 0, rowCount: 1, columnCount: 1, cellCount: 1 },
  pendingMouseSelection: false, extendSelectionOnClick: false,
  sheetFilterMenuColumn: null, sheetFilterValues: [], sheetPendingFilterValues: new Set(), sheetFilterSearch: '',
  update: null, notifications: [], ribbonTab: 'home', ribbonCollapsed: false, fileBackstageOpen: false, theme: 'light', showRuler: true,
  installedApps: [], hiddenProducts: [], setupComplete: false, firstRunSelection: new Set(installableCatalog.map(item => item.id)),
  slideTheme: 'lavender', focusMode: false, editorZoom: 100, sheetZoom: 100,
  selectedSlideObjectId: null, selectedSlideObjectIds: [], selectedSlideObjectSlideId: null,
  languageCatalog: [], installedLanguagePacks: [], spellCheckerLanguages: [], usesNativeMacSpellChecker: false,
  displayLanguage: 'en-AU', proofingLanguage: 'en-AU',
  installedDictionaries: [], dictionaryCatalogue: [], selectedDictionary: localStorage.getItem('brightdesk-selected-dictionary') || ''
};
const editor = $('editor'), sheetWrap = $('sheet-wrap'), slideWrap = $('slide-wrap'), notesWrap = $('notes-wrap');
const pageLayout = window.BrightdeskPageLayout;
const pagePagination = window.BrightdeskPagePagination;
const pagesStyleSets = window.BrightdeskPagesStyleSets;
const pagesReferences = window.BrightdeskPagesReferences;
const pagesReadAloud = window.BrightdeskPagesReadAloud;
const pagesTheme = window.BrightdeskPagesTheme;
const pagesRibbonControls = window.BrightdeskPagesRibbonControls;
const pagesTextSearch = window.BrightdeskTextSearch;
const commonJsonStorage = window.BrightdeskCommonLibs;
const workbookModel = window.BrightdeskWorkbookModel;
const sheetNavigation = window.BrightdeskSheetNavigation;
const sheetHistory = window.BrightdeskSheetHistory;
const cellFormatting = window.BrightdeskCellFormatting;
const sheetClipboard = window.BrightdeskSheetClipboard;
const sheetRange = window.BrightdeskSheetRange;
const sheetDataTools = window.BrightdeskSheetDataTools;
const sheetTables = window.BrightdeskSheetTables;
const sheetFill = window.BrightdeskSheetFill;
const slideTypography = window.BrightdeskSlideTypography;
const slideService = window.BrightdeskSlidesService;
const slideObjectsService = window.BrightdeskSlideObjectsService;
const slideShapesRenderer = window.BrightdeskSlideShapesRenderer;
const todoTypography = window.BrightdeskTodoTypography;
if (!todoTypography) throw new Error('Brightdesk To Do typography helper was not loaded.');
const notesWorkspace = window.BrightdeskNotesWorkspace;
if (!notesWorkspace || typeof notesWorkspace.buildPageTree !== 'function') throw new Error('The Brightdesk Notes page hierarchy helper was not loaded.');
if (!slideTypography || !slideService || !slideObjectsService || !slideShapesRenderer) {
  throw new Error('A required local Brightdesk Decks module was not loaded.');
}
if (!workbookModel || !sheetNavigation || !sheetHistory || !cellFormatting || !sheetClipboard || !sheetRange || !sheetDataTools || !sheetTables || !sheetFill) {
  throw new Error('A required local Brightdesk Sheets workbook module was not loaded.');
}
if (!pagePagination || !pagesStyleSets || !pagesReferences || !pagesReadAloud || !pagesTheme || !pagesRibbonControls || !pagesTextSearch || !commonJsonStorage) {
  throw new Error('A required local Brightdesk Pages workspace module was not loaded.');
}
let pagesFileReturnFocus = null;
let pagesReadAloudQueue = [];
let pagesReadAloudIndex = 0;
let pagesReadAloudVoice = null;
let pagesReadAloudRunId = 0;

function clone(value) { return JSON.parse(JSON.stringify(value)); }
const workbookHistory = sheetHistory.createHistory({ limit: 100, clone });
function activeDoc() { return state.docs[state.app]; }
function setStatus(message) {
  $('save-status').textContent = message;
  const sheetMessage = $('sheet-status-message');
  if (sheetMessage) sheetMessage.textContent = message;
}
function persist() {
  try {
    if (state.docs.sheets && Array.isArray(state.docs.sheets.worksheets)) {
      sheetTables.synchronizeWorkbookTableHeaders(state.docs.sheets);
      workbookModel.syncActiveWorksheet(state.docs.sheets);
    }
    if (launchAppId) localStorage.setItem(`brightdesk-doc-${launchAppId}-v1`, JSON.stringify(state.docs[launchAppId]));
    else localStorage.setItem('brightdesk-docs-v3', JSON.stringify(state.docs));
    setStatus('Saved on this device');
    return true;
  } catch (error) { setStatus('Could not save locally'); console.error(error); return false; }
}
function createNotesId(prefix) {
  const uuid = globalThis.crypto?.randomUUID?.();
  return prefix + '-' + (uuid || (Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10)));
}

function normalizeNotesDocument(value) {
  const source = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const legacyTitle = typeof source.title === 'string' && source.title.trim() && source.title !== 'My notes'
    ? source.title.trim().slice(0, 200)
    : 'Untitled note';
  let notebooks = Array.isArray(source.notebooks) ? source.notebooks : [];
  if (!notebooks.length) {
    const legacyPages = Array.isArray(source.pages) ? source.pages : [];
    const pages = legacyPages.length ? legacyPages : [{
      id: createNotesId('note-page'),
      parentId: null,
      title: legacyTitle,
      text: typeof source.text === 'string' ? source.text : ''
    }];
    notebooks = [{ id: createNotesId('notes-notebook'), title: 'Personal', pages }];
  }
  const usedNotebookIds = new Set();
  const usedPageIds = new Set();
  notebooks = notebooks.slice(0, 100).map((notebook, index) => {
    const id = typeof notebook?.id === 'string' && notebook.id && !usedNotebookIds.has(notebook.id)
      ? notebook.id : createNotesId('notes-notebook');
    usedNotebookIds.add(id);
    const title = typeof notebook?.title === 'string' && notebook.title.trim()
      ? notebook.title.trim().slice(0, 100) : 'Notebook ' + (index + 1);
    let pages = Array.isArray(notebook?.pages) ? notebook.pages : [];
    pages = pages.slice(0, 5000).map((page, pageIndex) => {
      const pageId = typeof page?.id === 'string' && page.id && !usedPageIds.has(page.id)
        ? page.id : createNotesId('note-page');
      usedPageIds.add(pageId);
      return {
        id: pageId,
        parentId: typeof page?.parentId === 'string' && page.parentId !== pageId ? page.parentId : null,
        title: typeof page?.title === 'string' && page.title.trim()
          ? page.title.trim().slice(0, 200) : 'Untitled note ' + (pageIndex + 1),
        text: typeof page?.text === 'string' ? page.text : ''
      };
    });
    if (!pages.length) pages.push({ id: createNotesId('note-page'), parentId: null, title: 'Untitled note', text: '' });
    return { id, title, pages };
  });
  if (!notebooks.length) notebooks = [{ id: createNotesId('notes-notebook'), title: 'Personal', pages: [{ id: createNotesId('note-page'), parentId: null, title: 'Untitled note', text: '' }] }];
  const activeNotebookId = notebooks.some(notebook => notebook.id === source.activeNotebookId)
    ? source.activeNotebookId : notebooks[0].id;
  const activeNotebook = notebooks.find(notebook => notebook.id === activeNotebookId);
  const activePageId = activeNotebook.pages.some(page => page.id === source.activePageId)
    ? source.activePageId : activeNotebook.pages[0].id;
  const activePage = activeNotebook.pages.find(page => page.id === activePageId);
  return {
    ...source,
    title: typeof source.title === 'string' && source.title.trim() ? source.title.trim().slice(0, 200) : 'My notes',
    text: activePage?.text || '',
    notebooks,
    activeNotebookId,
    activePageId
  };
}

function activeNotesNotebook(doc = activeDoc()) {
  const notebooks = Array.isArray(doc?.notebooks) ? doc.notebooks : [];
  return notebooks.find(notebook => notebook.id === doc.activeNotebookId) || notebooks[0];
}

function activeNotesPage(doc = activeDoc()) {
  const notebook = activeNotesNotebook(doc);
  const pages = Array.isArray(notebook?.pages) ? notebook.pages : [];
  return pages.find(page => page.id === doc.activePageId) || pages[0];
}

function renderNotesPageTree() {
  const doc = activeDoc();
  const notebook = activeNotesNotebook(doc);
  const container = $('notes-page-tree');
  container.replaceChildren();
  const query = $('notes-page-search').value.trim().toLocaleLowerCase();
  const roots = notesWorkspace.buildPageTree(notebook.pages);
  const filter = nodes => nodes.map(node => ({
    page: node.page,
    children: filter(node.children)
  })).filter(node => !query || node.page.title.toLocaleLowerCase().includes(query) || node.children.length);
  const visibleRoots = filter(roots);
  const appendNode = (node, depth) => {
    const page = node.page;
    const row = document.createElement('div');
    row.className = 'notes-page-row';
    row.style.setProperty('--notes-depth', String(Math.min(depth, 10)));
    const select = document.createElement('button');
    select.type = 'button';
    select.className = 'notes-page-select';
    select.classList.toggle('active', page.id === doc.activePageId);
    select.setAttribute('aria-current', page.id === doc.activePageId ? 'page' : 'false');
    select.textContent = page.title;
    select.addEventListener('click', () => {
      doc.activePageId = page.id;
      doc.text = page.text;
      persist();
      renderNotesWorkspace();
    });
    const addChild = document.createElement('button');
    addChild.type = 'button';
    addChild.className = 'notes-page-add-child';
    addChild.textContent = '+';
    addChild.title = 'Create a subpage';
    addChild.setAttribute('aria-label', 'Create a subpage under ' + page.title);
    addChild.addEventListener('click', () => createNotesPage(page.id));
    row.append(select, addChild);
    container.append(row);
    for (const child of node.children) appendNode(child, depth + 1);
  };
  for (const root of visibleRoots) appendNode(root, 0);
  if (!visibleRoots.length) {
    const empty = document.createElement('p');
    empty.className = 'notes-page-empty';
    empty.textContent = query ? 'No matching pages.' : 'This notebook has no pages yet.';
    container.append(empty);
  }
  $('notes-page-count').textContent = notebook.pages.length + (notebook.pages.length === 1 ? ' page' : ' pages');
}

function renderNotesWorkspace() {
  const doc = normalizeNotesDocument(activeDoc());
  state.docs.notes = doc;
  const notebook = activeNotesNotebook(doc);
  const notebookSelect = $('notes-notebook-select');
  notebookSelect.replaceChildren();
  for (const item of doc.notebooks) {
    const option = document.createElement('option');
    option.value = item.id;
    option.textContent = item.title;
    notebookSelect.append(option);
  }
  notebookSelect.value = notebook.id;
  const page = activeNotesPage(doc);
  $('notes-page-title').value = page.title;
  $('notes-page-location').textContent = notebook.title;
  $('notes-editor').value = page.text;
  $('notes-add-subpage').disabled = !page;
  $('notes-delete-page').disabled = notebook.pages.length <= 1;
  renderNotesPageTree();
}

function selectNotesNotebook(notebookId) {
  const doc = normalizeNotesDocument(activeDoc());
  const notebook = doc.notebooks.find(item => item.id === notebookId);
  if (!notebook) return;
  doc.activeNotebookId = notebook.id;
  doc.activePageId = notebook.pages[0].id;
  doc.text = notebook.pages[0].text;
  state.docs.notes = doc;
  persist();
  renderNotesWorkspace();
}

function createNotesNotebook() {
  const doc = normalizeNotesDocument(activeDoc());
  const page = { id: createNotesId('note-page'), parentId: null, title: 'Untitled note', text: '' };
  const notebook = { id: createNotesId('notes-notebook'), title: 'New notebook', pages: [page] };
  doc.notebooks.push(notebook);
  doc.activeNotebookId = notebook.id;
  doc.activePageId = page.id;
  doc.text = '';
  state.docs.notes = doc;
  persist();
  renderNotesWorkspace();
  $('notes-notebook-select').focus();
}

function createNotesPage(parentId = null) {
  const doc = normalizeNotesDocument(activeDoc());
  const notebook = activeNotesNotebook(doc);
  const page = { id: createNotesId('note-page'), parentId: parentId || null, title: 'Untitled note', text: '' };
  notebook.pages.push(page);
  doc.activePageId = page.id;
  doc.activeNotebookId = notebook.id;
  doc.text = '';
  state.docs.notes = doc;
  persist();
  renderNotesWorkspace();
  $('notes-page-title').focus();
  $('notes-page-title').select();
}

function renameActiveNotesPage() {
  const doc = normalizeNotesDocument(activeDoc());
  const page = activeNotesPage(doc);
  page.title = $('notes-page-title').value.trim().slice(0, 200) || 'Untitled note';
  state.docs.notes = doc;
  persist();
  renderNotesWorkspace();
}

function deleteActiveNotesPage() {
  const doc = normalizeNotesDocument(activeDoc());
  const notebook = activeNotesNotebook(doc);
  const page = activeNotesPage(doc);
  if (!page || notebook.pages.length <= 1 || !confirm('Delete this note page?')) return;
  for (const child of notebook.pages) {
    if (child.parentId === page.id) child.parentId = page.parentId || null;
  }
  notebook.pages = notebook.pages.filter(item => item.id !== page.id);
  const next = notebook.pages.find(item => item.id === page.parentId) || notebook.pages[0];
  doc.activePageId = next.id;
  doc.activeNotebookId = notebook.id;
  doc.text = next.text;
  state.docs.notes = doc;
  persist();
  renderNotesWorkspace();
}

function updateActiveNotesPageText(value) {
  const doc = normalizeNotesDocument(activeDoc());
  const page = activeNotesPage(doc);
  page.text = String(value ?? '');
  doc.text = page.text;
  state.docs.notes = doc;
}

function loadLocal() {
  try {
    const stored = JSON.parse(localStorage.getItem('brightdesk-docs-v3') || localStorage.getItem('brightdesk-docs-v2') || 'null');
    if (stored && typeof stored === 'object') state.docs = { ...clone(defaults), ...stored };
    for (const id of Object.keys(defaults)) {
      try { const separate = JSON.parse(localStorage.getItem(`brightdesk-doc-${id}-v1`) || 'null'); if (separate && typeof separate === 'object') state.docs[id] = separate; } catch { /* Keep the last valid document data. */ }
    }
    state.docs.sheets = workbookModel.normalizeWorkbook(state.docs.sheets, defaults.sheets.cells);
    slideService.normalizePresentation(state.docs.slides);
    state.docs.notes = normalizeNotesDocument(state.docs.notes);
    const appSetup = JSON.parse(localStorage.getItem('brightdesk-app-setup-v1') || 'null');
    const resolvedSetup = resolveAppSetup(appSetup, launchAppId, installableCatalog.map(item => item.id), window.brightdesk.suiteLaunchedProduct);
    state.installedApps = resolvedSetup.installedApps;
    state.hiddenProducts = Array.isArray(appSetup?.hiddenProducts) ? appSetup.hiddenProducts.filter(id => state.installedApps.includes(id)) : [];
    state.setupComplete = resolvedSetup.setupComplete;
    if (!launchAppId && appSetup?.schemaVersion !== resolvedSetup.schemaVersion) saveAppSetup();
    if (launchAppId) { state.app = launchAppId; state.view = 'workspace'; }
    else if (!state.setupComplete) state.view = 'manager';
    else { state.view = 'home'; if (!installedApp(state.app)) state.app = state.installedApps[0] || 'pages'; }
    state.displayLanguage = localStorage.getItem('brightdesk-display-language') || 'en-AU';
    state.proofingLanguage = localStorage.getItem('brightdesk-proofing-language') || state.displayLanguage;
    state.theme = pagesTheme.normalizeTheme(localStorage.getItem('brightdesk-pages-theme'));
    state.ribbonCollapsed = localStorage.getItem('brightdesk-pages-ribbon-collapsed') === 'true';
    try {
      const history = JSON.parse(localStorage.getItem('brightdesk-notifications-v1') || '[]');
      state.notifications = Array.isArray(history) ? history.filter(item => item && typeof item.title === 'string' && typeof item.message === 'string').slice(0, 30) : [];
    } catch { state.notifications = []; }
  } catch (error) { console.warn('Local project or app settings could not be read.', error); state.view = 'manager'; }
}
function saveAppSetup() {
  localStorage.setItem('brightdesk-app-setup-v1', JSON.stringify({ schemaVersion: 2, installedApps: state.installedApps, hiddenProducts: state.hiddenProducts, setupComplete: state.setupComplete }));
}
function installedApp(id) { return state.installedApps.includes(id); }
function appLabel(id) { return catalog.find(item => item.id === id)?.name || id; }
function appIconPath(item) {
  return `assets/icons/${item.iconAsset}`;
}


const SAFE_PAGES_FONT_FAMILIES = Object.freeze({
  'Inter': 'Inter',
  'Source Sans 3': '"Source Sans 3"',
  'Source Serif 4': '"Source Serif 4"',
  'JetBrains Mono': '"JetBrains Mono"',
  'Archivo': 'Archivo',
  'Geist Mono': '"Geist Mono"',
  'Roboto': 'Roboto',
  'Open Sans': '"Open Sans"',
  'IBM Plex Sans': '"IBM Plex Sans"',
  'Playfair Display': '"Playfair Display"',
  'Carter One': '"Carter One"',
  // Microsoft Aptos is OS-installed only; Brightdesk must not bundle or embed these binaries.
  'Aptos': 'Aptos',
  'Aptos Display': '"Aptos Display"',
  'Aptos Mono': '"Aptos Mono"',
  'Aptos Narrow': '"Aptos Narrow"',
  'Aptos Serif': '"Aptos Serif"',
  'Arial': 'Arial, sans-serif',
  'Calibri': 'Calibri, Arial, sans-serif',
  'Courier New': '"Courier New", monospace',
  'Georgia': 'Georgia, serif',
  'Times New Roman': '"Times New Roman", serif',
  'Verdana': 'Verdana, sans-serif'
});
const SAFE_PAGES_FONT_SIZES = new Set(['8pt','9pt','10pt','11pt','12pt','14pt','16pt','18pt','20pt','24pt','28pt','36pt','48pt','72pt']);

function isSafePagesInlineStyle(value) {
  if (typeof value !== 'string' || value.length > 256) return false;
  const declarations = value.split(';').map(item => item.trim()).filter(Boolean);
  if (!declarations.length || declarations.length > 2) return false;
  const seen = new Set();
  return declarations.every(declaration => {
    const separator = declaration.indexOf(':');
    if (separator < 1) return false;
    const property = declaration.slice(0, separator).trim().toLowerCase();
    const rawValue = declaration.slice(separator + 1).trim();
    const normalValue = rawValue.replace(/'/g, '"').replace(/\s+/g, ' ').toLowerCase();
    if (seen.has(property)) return false;
    seen.add(property);
    if (property === 'font-family') {
      return Object.values(SAFE_PAGES_FONT_FAMILIES).some(font => font.replace(/\s+/g, ' ').toLowerCase() === normalValue);
    }
    if (property === 'font-size') return SAFE_PAGES_FONT_SIZES.has(normalValue);
    return false;
  });
}

function safeHtml(html) {
  const parsed = new DOMParser().parseFromString(String(html || ''), 'text/html');
  const allowed = new Set(['P','DIV','H1','H2','H3','STRONG','B','EM','I','U','UL','OL','LI','BLOCKQUOTE','BR','SPAN','A','TABLE','THEAD','TBODY','TFOOT','TR','TD','TH','HR']);
  const walk = (node) => {
    [...node.childNodes].forEach(child => {
      if (child.nodeType === Node.ELEMENT_NODE) {
        if (!allowed.has(child.tagName)) { child.replaceWith(document.createTextNode(child.textContent || '')); return; }
        [...child.attributes].forEach(attr => {
          const isCell = child.tagName === 'TD' || child.tagName === 'TH';
          const isSpan = isCell && (attr.name === 'colspan' || attr.name === 'rowspan') && /^[1-9]\d{0,2}$/.test(attr.value) && Number(attr.value) <= 100;
          const isPageBreak = child.tagName === 'HR' && attr.name === 'data-pages-page-break' && attr.value === 'true';
          const isDocxSourceParagraph = ['P','H1','H2','H3'].includes(child.tagName) && attr.name === 'data-bd-docx-source-paragraph' && /^(0|[1-9]\d{0,5})$/.test(attr.value) && Number(attr.value) <= 100000;
          const isTitleStyle = child.tagName === 'P' && attr.name === 'class' && attr.value === 'pages-doc-title';
          const isNoSpacingStyle = child.tagName === 'P' && attr.name === 'class' && attr.value === 'pages-doc-no-spacing';
          const isSubtitleStyle = child.tagName === 'P' && attr.name === 'class' && attr.value === 'pages-doc-subtitle';
          const isHeadingId = ['H1','H2','H3'].includes(child.tagName) && attr.name === 'id' && pagesReferences.normalizeHeadingId(attr.value);
          const isTocClass = child.tagName === 'DIV' && attr.name === 'class' && attr.value === 'pages-toc';
          const isTocTitle = child.tagName === 'P' && attr.name === 'class' && attr.value === 'pages-toc-title';
          const isTocLevel = child.tagName === 'LI' && attr.name === 'class' && /^pages-toc-level-[23]$/.test(attr.value);
          const isInternalTocLink = child.tagName === 'A' && attr.name === 'href' && pagesReferences.normalizeHeadingHref(attr.value);
          const isInlineFontStyle = child.tagName === 'SPAN' && attr.name === 'style' && isSafePagesInlineStyle(attr.value);
          if (!isSpan && !isPageBreak && !isDocxSourceParagraph && !isTitleStyle && !isNoSpacingStyle && !isSubtitleStyle && !isHeadingId && !isTocClass && !isTocTitle && !isTocLevel && !isInternalTocLink && !isInlineFontStyle) child.removeAttribute(attr.name);
        });
        walk(child);
      } else if (child.nodeType !== Node.TEXT_NODE) child.remove();
    });
  };
  walk(parsed.body); return parsed.body.innerHTML;
}
function letter(n) { let result = ''; for (n++; n > 0; n = Math.floor((n - 1) / 26)) result = String.fromCharCode(65 + (n - 1) % 26) + result; return result; }
function cellRaw(row, col) { return String(activeDoc().cells?.[row]?.[col] ?? ''); }
function cellNumeric(row, col) {
  const doc = activeDoc();
  return window.BrightdeskFormula.calculateCell(doc.cells || [], row, col, new Set(), {
    worksheets: Array.isArray(doc.worksheets) ? doc.worksheets : [],
    activeWorksheetId: doc.activeWorksheetId,
    formulaDefinitions: doc.formulaDefinitions
  });
}
function colIndex(label) { return window.BrightdeskFormula.columnIndex(label); }
function ribbonGroup(toolbar, label) {
  const group = document.createElement('div'); group.className = 'ribbon-group';
  const commands = document.createElement('div'); commands.className = 'ribbon-command-row';
  const caption = document.createElement('span'); caption.className = 'ribbon-group-label'; caption.textContent = label;
  group.append(commands, caption); toolbar.append(group); return commands;
}
function renderRibbonTabs() {
  const tabs = $('ribbon-tabs'); tabs.innerHTML = '';
  const toolbar = $('toolbar');
  toolbar.setAttribute('role', 'tabpanel');
  toolbar.setAttribute('aria-label', 'Ribbon commands');
  const availableTabs = ribbonTabs[state.app] || ['home'];
  if (!availableTabs.includes(state.ribbonTab)) state.ribbonTab = availableTabs[0] || 'home';
  availableTabs.forEach(tabKey => {
    const tab = t(`ribbon.${tabKey}`);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'ribbon-tab';
    button.id = `ribbon-tab-${state.app}-${tabKey}`;
    button.textContent = tab;
    button.dataset.ribbonTab = tabKey;
    button.tabIndex = state.ribbonTab === tabKey ? 0 : -1;
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-controls', 'toolbar');
    button.setAttribute('aria-selected', String(state.ribbonTab === tabKey));
    if (state.ribbonTab === tabKey) toolbar.setAttribute('aria-labelledby', button.id);
    button.classList.toggle('active', state.ribbonTab === tabKey);
    button.addEventListener('click', () => selectPagesRibbonTab(tabKey, true));
    button.addEventListener('dblclick', togglePagesRibbon);
    button.addEventListener('keydown', event => {
      const nextTabKey = pagesRibbonControls.getNextTabKey(availableTabs, tabKey, event.key);
      if (!nextTabKey) return;
      event.preventDefault();
      selectPagesRibbonTab(nextTabKey, true);
    });
    tabs.append(button);
  });
}
function renderToolbar() {
  const toolbar = $('toolbar'); toolbar.innerHTML = ''; renderRibbonTabs();
  const label = (key) => t(`common.${key}`);
  const group = (key) => ribbonGroup(toolbar, label(key));
  const addButton = (container, label, action, title = label) => {
    const button = document.createElement('button'); button.className = 'tool'; button.textContent = label; button.title = title;
    button.addEventListener('pointerdown', () => rememberPagesEditorSelection(true));
    button.addEventListener('click', action); container.append(button); return button;
  };
  const app = state.app, tab = state.ribbonTab;
  if (app === 'pages') {
    if (tab === 'home') {
      const font = group('text');
      addPagesFontControls(toolbar);
      [[label('bold'),'bold'],[label('italic'),'italic'],[label('underline'),'underline'],[label('heading1'),'heading'],[label('heading2'),'subheading']].forEach(([label, cmd]) => addButton(font, label, () => {
        editor.focus(); if (cmd === 'heading') document.execCommand('formatBlock', false, 'H1'); else if (cmd === 'subheading') document.execCommand('formatBlock', false, 'H2'); else document.execCommand(cmd); persist(); refreshPagesOutline();
      }, label));
      addPagesStylesGallery(toolbar);
      const para = group('paragraph');
      addButton(para, label('bullets'), () => { editor.focus(); document.execCommand('insertUnorderedList'); persist(); });
      addButton(para, label('numbering'), () => { editor.focus(); document.execCommand('insertOrderedList'); persist(); });
      addButton(para, label('quote'), () => { editor.focus(); document.execCommand('formatBlock', false, 'BLOCKQUOTE'); persist(); });
      const edit = group('editing');
      addButton(edit, 'Find & Replace', openPagesFindPanel, 'Find and replace text in this document');
      addButton(edit, label('undo'), () => { editor.focus(); document.execCommand('undo'); persist(); });
      addButton(edit, label('redo'), () => { editor.focus(); document.execCommand('redo'); persist(); });
      addButton(group('export'), label('pdf'), exportPdf, 'Export as PDF');
    } else if (tab === 'insert') {
      const insert = group('tools');
      addButton(insert, label('table'), () => { editor.focus(); document.execCommand('insertHTML', false, '<table><tbody><tr><td> </td><td> </td></tr><tr><td> </td><td> </td></tr></tbody></table><p></p>'); persist(); });
      addButton(insert, label('horizontalLine'), () => { editor.focus(); document.execCommand('insertHorizontalRule'); persist(); });
      addButton(insert, label('date'), () => { editor.focus(); document.execCommand('insertText', false, new Date().toLocaleDateString()); persist(); });
      addButton(insert, 'Page break', insertPagesPageBreak, 'Start a new page at this point');
    } else if (tab === 'design') {
      addPagesDesignGallery(toolbar);
      addPagesWatermarkControl(toolbar);
    } else if (tab === 'layout') {
      const layout = group('paragraph');
      [[label('alignLeft'),'justifyLeft'],[label('centre'),'justifyCenter'],[label('alignRight'),'justifyRight'],[label('justify'),'justifyFull']].forEach(([label, command]) => addButton(layout, label, () => { editor.focus(); document.execCommand(command); persist(); }));
      const page = group('Page setup');
      const addPageSelect = (caption, key, options) => {
        const wrap = document.createElement('label'); wrap.className = 'page-setting'; wrap.textContent = caption;
        const select = document.createElement('select'); select.className = 'page-setting-select'; select.setAttribute('aria-label', caption);
        options.forEach(([value, text]) => { const option = document.createElement('option'); option.value = value; option.textContent = text; select.append(option); });
        const current = pageLayout.normalizePageLayout(activeDoc().pageSettings || {}); select.value = current[key];
        select.addEventListener('change', () => { const next = pageLayout.normalizePageLayout({ ...activeDoc().pageSettings, [key]: select.value }); activeDoc().pageSettings = next; applyPageLayout(); activeDoc().html = serializePagesDocument(); persist(); });
        wrap.append(select); page.append(wrap);
      };
      addPageSelect('Paper', 'size', [['A4','A4'],['Letter','US Letter'],['Legal','US Legal']]);
      addPageSelect('Orientation', 'orientation', [['portrait','Portrait'],['landscape','Landscape']]);
      addPageSelect('Margins', 'margin', [['normal','Normal'],['narrow','Narrow'],['moderate','Moderate'],['wide','Wide']]);
    } else if (tab === 'references') {
      const references = group('Document references');
      addButton(references, 'Table of contents', insertOrUpdatePagesTableOfContents, 'Insert or update a linked table of contents from document headings');
    } else if (tab === 'review') {
      const review = group('proofing');
      addButton(review, label('wordCount'), () => { const count = (editor.innerText.trim().match(/\S+/g) || []).length; setStatus(`${count} ${t('common.words')}`); });
      addButton(review, label('spellCheck'), () => { editor.spellcheck = !editor.spellcheck; setStatus(`Spell check ${editor.spellcheck ? 'on' : 'off'}`); });
      const aloud = group('Read Aloud');
      addButton(aloud, 'Read aloud / Pause', togglePagesReadAloud, 'Start, pause or resume using a local system voice only');
      addButton(aloud, 'Stop', () => stopPagesReadAloud(), 'Stop reading the document');
    } else {
      const view = group('zoom');
      const themeButton = addButton(view, state.theme === 'dark' ? 'Light mode' : 'Dark mode', togglePagesTheme, 'Switch the Pages workspace between light and dark themes');
      themeButton.setAttribute('aria-pressed', String(state.theme === 'dark'));
      addButton(view, label('zoomOut'), () => changeEditorZoom(-10)); addButton(view, '100%', () => { state.editorZoom = 100; applyEditorZoom(); }); addButton(view, label('zoomIn'), () => changeEditorZoom(10));
      const rulerButton = addButton(view, 'Show ruler', () => {
        state.showRuler = !state.showRuler;
        updatePagesRuler();
        renderToolbar();
      }, 'Show or hide the document ruler');
      rulerButton.setAttribute('aria-pressed', String(state.showRuler));
      rulerButton.classList.toggle('is-selected', state.showRuler);
      addButton(view, label('focusMode'), () => { state.focusMode = !state.focusMode; $('workspace').classList.toggle('focus-mode', state.focusMode);
    $('workspace').classList.toggle('todo-mode', state.app === 'todo'); });
    }
  } else if (app === 'sheets') {
    if (tab === 'home') {
      const grid = group('cells'); addButton(grid, `+ ${label('row')}`, () => addSheetRow()); addButton(grid, `+ ${label('column')}`, () => addSheetColumn());
      const style = selectedCellStyle();
      const formatting = ribbonGroup(toolbar, 'Cell formatting');
      for (const [caption, property] of [['B', 'bold'], ['I', 'italic'], ['U', 'underline']]) {
        const button = addButton(formatting, caption, () => applySelectedCellStyle({ [property]: !selectedCellStyle()[property] }), property[0].toUpperCase() + property.slice(1));
        button.setAttribute('aria-pressed', String(style[property]));
        button.classList.toggle('active', style[property]);
      }
      addCellStyleSelect(formatting, 'Font family', [
        ['', 'Default (Inter)'],
        ['Inter', 'Inter'],
        ['Roboto', 'Roboto'],
        ['Open Sans', 'Open Sans'],
        ['IBM Plex Sans', 'IBM Plex Sans'],
        ['Playfair Display', 'Playfair Display'],
        ['Archivo', 'Archivo'],
        ['Geist Mono', 'Geist Mono'],
        ['Carter One', 'Carter One'],
        ['Aptos', 'Aptos — local font only'],
        ['Aptos Display', 'Aptos Display — local font only'],
        ['Aptos Mono', 'Aptos Mono — local font only'],
        ['Aptos Narrow', 'Aptos Narrow — local font only'],
        ['Aptos Serif', 'Aptos Serif — local font only']
      ], style.fontFamily || '', value => applySelectedCellStyle({ fontFamily: value || null }));
      addCellStyleSelect(formatting, 'Fill', [
        ['', 'None'], ['#EDF7F1', 'Soft green'], ['#FFF4CE', 'Soft yellow'], ['#F1F3F5', 'Light grey']
      ], style.fill || '', value => applySelectedCellStyle({ fill: value || null }));
      addCellStyleSelect(formatting, 'Text', [
        ['', 'Default'], ['#1E6847', 'Dark green'], ['#24334B', 'Navy'], ['#8A3434', 'Dark red']
      ], style.color || '', value => applySelectedCellStyle({ color: value || null }));
      addCellStyleSelect(formatting, 'Number', [
        ['general', 'General'], ['number', 'Number'], ['currency', 'Currency (AUD)'], ['percent', 'Percentage'], ['date', 'Date']
      ], style.numberFormat, value => applySelectedCellStyle({ numberFormat: value }));
      addButton(formatting, 'Clear format', clearSelectedCellStyle, 'Clear formatting on the selected cell');
      const editing = group('editing');
      addButton(editing, 'Undo', () => applySheetHistory('undo'), 'Undo the last spreadsheet change');
      addButton(editing, 'Redo', () => applySheetHistory('redo'), 'Redo the last undone spreadsheet change');
      const fill = group('fill');
      addButton(fill, 'Fill Down', fillSelectedRangeDown, 'Repeat the first selected row down the selected range');
      addButton(fill, 'Fill Right', fillSelectedRangeRight, 'Repeat the first selected column across the selected range');
    } else if (tab === 'insert') {
      const insert = group('tools');
      addButton(insert, label('newRow'), addSheetRow);
      addButton(insert, label('newColumn'), addSheetColumn);
      addButton(insert, 'Table', createStructuredTable, 'Create a formatted table from the selected cell range');
    } else if (tab === 'formulas') {
      const fn = group('functions');
      ['SUM','AVERAGE','MIN','MAX','COUNT'].forEach(name => addButton(fn, name, () => insertColumnFormula(name), `Insert ${name} formula for the selected column`));
    } else if (tab === 'data') {
      const data = group('sort');
      addButton(data, label('sortAZ'), () => sortSheetColumn(false));
      addButton(data, label('sortZA'), () => sortSheetColumn(true));
      const filterButton = addButton(data, 'Filter', toggleSheetAutoFilter, 'Turn worksheet filters on or off');
      filterButton.setAttribute('aria-pressed', String(activeDoc().autoFilter?.enabled === true));
      filterButton.classList.toggle('active', activeDoc().autoFilter?.enabled === true);
      const clearFilters = addButton(data, 'Clear all filters', clearAllSheetFilters, 'Show all rows on this worksheet');
      clearFilters.disabled = !Object.keys(activeDoc().autoFilter?.filters || {}).length;
      const table = selectedStructuredTable();
      addButton(data, 'Format as Table', createStructuredTable, 'Create a structured table from the selected cell range');
      const renameTable = addButton(data, 'Rename Table', renameStructuredTable, 'Rename the table containing the selected cell');
      renameTable.disabled = !table;
      const convertTable = addButton(data, 'Convert to Range', convertStructuredTableToRange, 'Keep the table data and formatting but remove table behaviour');
      convertTable.disabled = !table;
    } else {
      const view = group('zoom');
      addButton(view, label('zoomOut'), () => changeSheetZoom(-10)); addButton(view, `${state.sheetZoom}%`, () => { state.sheetZoom = 100; applySheetZoom(); }); addButton(view, label('zoomIn'), () => changeSheetZoom(10));
    }
  } else if (app === 'slides') {
    if (tab === 'home') {
      const slides = group('slides'); addButton(slides, label('newSlide'), addSlide); addButton(slides, label('duplicate'), duplicateSlide); addButton(slides, label('delete'), deleteSlide); addSlideLayoutSelect(slides);
      addSlideFontFamilySelect(group('text'));
    } else if (tab === 'insert') {
      const insert = group('slideContent'); addButton(insert, label('titleSlide'), () => addSlideWithContent('Title', 'Add a subtitle')); addButton(insert, label('textSlide'), () => addSlideWithContent('New section', 'Add your points here'));
      const shapes = group('slides.shapes');
      addButton(shapes, t('slides.shapeRectangle'), () => insertSlideShape('rectangle'));
      addButton(shapes, t('slides.shapeEllipse'), () => insertSlideShape('ellipse'));
      addButton(shapes, t('slides.shapeTriangle'), () => insertSlideShape('polygon', { sides: 3, label: t('slides.shapeTriangle') }));
      addButton(shapes, t('slides.shapeStar'), () => insertSlideShape('star'));
      addButton(shapes, t('slides.addConnector'), insertSlideConnector);
    } else if (tab === 'design') {
      const design = group('themes');
      [['Lavender','lavender'],['Midnight','midnight'],['Paper','paper']].forEach(([label, theme]) => addButton(design, label, () => setSlideTheme(theme)));
    } else if (tab === 'slideShow') {
      const show = group('startPresentation'); addButton(show, label('fromCurrentSlide'), presentSlides);
    } else {
      const view = group('zoom'); addButton(view, label('fitSlide'), () => { slideWrap.scrollTop = 0; setStatus('Slide fitted to workspace'); });
      addButton(view, label('slideCount'), () => setStatus(`${activeDoc().slides.length} slides`));
    }
  } else if (app === 'notes') {
    if (tab === 'home') {
      const note = group('note'); addButton(note, label('exportNote'), exportCurrent);
      addButton(note, label('clearNote'), () => { if (confirm('Clear this note?')) { $('notes-editor').value = ''; updateActiveNotesPageText(''); persist(); } });
    } else if (tab === 'insert') {
      const insert = group('tools');
      addButton(insert, label('date'), () => insertNoteText(new Date().toLocaleDateString()));
      addButton(insert, label('divider'), () => insertNoteText('\n\n---\n\n'));
      addButton(insert, label('checklistItem'), () => insertNoteText('\n☐ '));
    } else {
      const view = group('zoom'); addButton(view, label('focusMode'), () => { state.focusMode = !state.focusMode; $('workspace').classList.toggle('focus-mode', state.focusMode); });
    }
  } else if (genericConfigs[app]) {
    const tools = group('tools');
    addButton(tools, 'New section', () => { editor.focus(); document.execCommand('insertHTML', false, '<h2>New section</h2><p>Start writing here.</p>'); persist(); });
    addButton(tools, 'Checklist', () => { editor.focus(); document.execCommand('insertHTML', false, '<p>☐ Task</p>'); persist(); });
    addButton(tools, 'Date', () => { editor.focus(); document.execCommand('insertText', false, new Date().toLocaleDateString()); persist(); });
    addButton(tools, 'Export PDF', exportPdf, 'Export the current Brightdesk module document as PDF');
  }
  if (state.installedDictionaries.length) {
    const dictionaryTools = ribbonGroup(toolbar, 'Dictionary');
    addButton(dictionaryTools, 'Check spelling', checkCurrentDocumentSpelling, 'Check this document with the selected open-source dictionary');
  }
}
function addSheetRow() {
  try {
    const cells = sheetNavigation.appendSheetRow(activeDoc().cells || []);
    recordSheetHistory();
    activeDoc().cells = cells;
    renderSheet();
    persist();
  } catch (error) { setStatus('Could not add row: ' + error.message); }
}
function addSheetColumn() {
  try {
    const cells = sheetNavigation.appendSheetColumn(activeDoc().cells || []);
    recordSheetHistory();
    activeDoc().cells = cells;
    renderSheet();
    persist();
  } catch (error) { setStatus('Could not add column: ' + error.message); }
}
function insertColumnFormula(name) {
  const { row, col } = state.selectedCell; const column = letter(col);
  const start = row > 0 ? 1 : 2; const end = row > 0 ? row : Math.max(6, row + 6);
  const value = `=${name}(${column}${start}:${column}${end})`; setCell(row, col, value); renderSheet();
}
function sortSheetColumn(descending) {
  recordSheetHistory();
  const doc = activeDoc();
  const worksheet = doc.worksheets?.find(sheet => sheet.id === doc.activeWorksheetId);
  const sorted = sheetDataTools.sortWorksheet(doc.cells || [], doc.styles || {}, state.selectedCell.col, {
    descending,
    worksheetName: worksheet?.name,
    resolveValue: resolveSheetFilterValue
  });
  doc.cells = sorted.cells;
  doc.styles = sorted.styles;
  if (worksheet?.name && sorted.destinationBySourceRow instanceof Map) {
    for (const otherWorksheet of doc.worksheets || []) {
      if (otherWorksheet.id === doc.activeWorksheetId || !Array.isArray(otherWorksheet.cells)) continue;
      otherWorksheet.cells = otherWorksheet.cells.map(row => Array.isArray(row)
        ? row.map(value => typeof value === 'string'
          ? sheetDataTools.translateExternalFormulaRow(value, sorted.destinationBySourceRow, worksheet.name)
          : value)
        : row);
    }
  }
  persist();
  keepSelectedSheetCellVisible();
  renderSheet();
  renderToolbar();
  setStatus('Sorted column ' + letter(state.selectedCell.col) + (descending ? ' Z to A' : ' A to Z'));
}
function applyPageLayout() {
  if (!pageLayout || state.app !== 'pages') return;
  applyPagesDocumentDesign();
  const settings = pageLayout.normalizePageLayout(activeDoc().pageSettings || {});
  activeDoc().pageSettings = settings;
  paginatePagesDocument();
  updatePagesRuler();
}
function changeEditorZoom(delta) { state.editorZoom = Math.max(70, Math.min(160, state.editorZoom + delta)); applyEditorZoom(); }
function applyEditorZoom() { editor.style.fontSize = `${14 * state.editorZoom / 100}px`; setStatus(`Document zoom ${state.editorZoom}%`); }
function changeSheetZoom(delta) { state.sheetZoom = Math.max(70, Math.min(160, state.sheetZoom + delta)); applySheetZoom(); }
function applySheetZoom() { sheetWrap.style.zoom = `${state.sheetZoom}%`; setStatus(`Sheet zoom ${state.sheetZoom}%`); }
function insertNoteText(value) { const input = $('notes-editor'); const start = input.selectionStart, end = input.selectionEnd; input.setRangeText(value, start, end, 'end'); updateActiveNotesPageText(input.value); persist(); input.focus(); }
function addSlideWithContent(title, body) {
  const doc = activeDoc();
  slideService.normalizePresentation(doc);
  if (doc.slides.length >= slideService.MAX_SLIDES) {
    setStatus(`A presentation can contain up to ${slideService.MAX_SLIDES.toLocaleString()} slides.`);
    return;
  }
  const nextIndex = doc.current + 1;
  doc.slides.splice(nextIndex, 0, slideService.createSlide({ title, body }));
  doc.current = nextIndex;
  renderSlides();
  renderToolbar();
  persist();
}
function setSlideTheme(theme) { state.slideTheme = theme; renderSlides(); setStatus(`${theme[0].toUpperCase()}${theme.slice(1)} theme selected`); }
function setCell(row,col,value) {
  const cells = activeDoc().cells;
  const current = String(cells?.[row]?.[col] ?? '');
  if (current === String(value ?? '')) return;
  recordSheetHistory();
  const updatedTableHeader = state.app === 'sheets'
    ? sheetTables.updateWorkbookTableHeader(activeDoc(), row, col, value)
    : null;
  if (!updatedTableHeader) {
    while (activeDoc().cells.length <= row) activeDoc().cells.push([]);
    while (activeDoc().cells[row].length <= col) activeDoc().cells[row].push('');
    activeDoc().cells[row][col] = String(value ?? '');
  }
  persist();
}
function refreshSheetValues() {
  sheetWrap.querySelectorAll('input.grid-cell').forEach(input => {
    if (document.activeElement === input) return;
    const row = Number(input.dataset.row), col = Number(input.dataset.col);
    input.value = formattedCellValue(row, col);
    applyCellVisualStyle(input, row, col);
  });
  updateSheetFormulaBar();
}
function renderSheet() {
  const rows = activeDoc().cells || (activeDoc().cells = clone(defaults.sheets.cells));
  const maxCols = rows.reduce((maximum, row) => Math.max(maximum, row.length), 12);
  const visibleRowIndexes = visibleSheetRowIndexes();
  const autoFilter = sheetDataTools.normalizeAutoFilterState(activeDoc().autoFilter);
  const table = document.createElement('table'); table.className = 'sheet';
  const thead = document.createElement('thead'), head = document.createElement('tr');
  const corner = document.createElement('th'); corner.textContent = ''; head.append(corner);
  for (let c = 0; c < maxCols; c += 1) {
    const th = document.createElement('th'); th.textContent = letter(c); head.append(th);
  }
  thead.append(head); table.append(thead);
  const tbody = document.createElement('tbody');
  visibleRowIndexes.forEach(rowIndex => {
    const row = rows[rowIndex];
    const tr = document.createElement('tr');
    tr.dataset.row = rowIndex;
    const rowHeader = document.createElement('th');
    rowHeader.textContent = String(rowIndex + 1);
    rowHeader.setAttribute('scope', 'row');
    tr.append(rowHeader);
    for (let c = 0; c < maxCols; c += 1) {
      const td = document.createElement('td');
      const input = document.createElement('input');
      input.className = 'grid-cell';
      input.value = formattedCellValue(rowIndex, c);
      input.dataset.row = rowIndex;
      input.dataset.col = c;
      input.setAttribute('aria-label', letter(c) + (rowIndex + 1));
      input.lang = state.proofingLanguage;
      applyCellVisualStyle(input, rowIndex, c);
      input.addEventListener('mousedown', event => {
        state.pendingMouseSelection = true;
        state.extendSelectionOnClick = Boolean(event.shiftKey && state.selectionAnchor);
        if (!state.extendSelectionOnClick) state.selectionAnchor = { row: rowIndex, col: c };
      });
      input.addEventListener('focus', () => {
        state.selectedCell = { row: rowIndex, col: c };
        if (!state.pendingMouseSelection) {
          state.selectionAnchor = { row: rowIndex, col: c };
          state.selectedRange = sheetRange.rangeFromCells(state.selectionAnchor, state.selectedCell);
        }
        input.value = cellRaw(rowIndex, c);
        applySheetRangeHighlight();
        renderToolbar();
        updateSheetFormulaBar();
      });
      input.addEventListener('click', () => {
        const focus = { row: rowIndex, col: c };
        if (!state.extendSelectionOnClick) state.selectionAnchor = focus;
        state.selectedCell = focus;
        state.selectedRange = sheetRange.rangeFromCells(state.selectionAnchor, focus);
        state.pendingMouseSelection = false;
        state.extendSelectionOnClick = false;
        applySheetRangeHighlight();
        renderToolbar();
        updateSheetFormulaBar();
      });
      input.addEventListener('blur', () => {
        if (input.dataset.edited !== 'true') input.value = formattedCellValue(rowIndex, c);
      });
      input.addEventListener('input', () => { input.dataset.edited = 'true'; });
      input.addEventListener('change', () => {
        const changed = input.dataset.edited === 'true';
        if (changed) setCell(rowIndex, c, input.value);
        input.dataset.edited = 'false';
        if (changed) refreshSheetAfterFilterableEdit();
        else refreshSheetValues();
      });
      input.addEventListener('keydown', event => navigateSheetCell(input, event));
      td.append(input);
      if (rowIndex === 0 && autoFilter.enabled) {
        td.classList.add('sheet-filter-cell');
        input.classList.add('has-filter-button');
        const filterButton = document.createElement('button');
        filterButton.type = 'button';
        filterButton.className = 'sheet-filter-trigger';
        const activeColumnFilter = Object.prototype.hasOwnProperty.call(autoFilter.filters, String(c));
        filterButton.classList.toggle('has-filter', activeColumnFilter);
        filterButton.textContent = '▾';
        filterButton.title = 'Filter column ' + letter(c);
        filterButton.dataset.column = String(c);
        filterButton.setAttribute('aria-label', (activeColumnFilter ? 'Edit active filter for column ' : 'Filter column ') + letter(c));
        filterButton.setAttribute('aria-expanded', String(state.sheetFilterMenuColumn === c));
        filterButton.addEventListener('click', event => {
          event.preventDefault();
          event.stopPropagation();
          if (state.sheetFilterMenuColumn === c) closeSheetFilterMenu();
          else openSheetFilterMenu(c);
        });
        td.append(filterButton);
        renderSheetFilterMenu(td, c);
      }
      tr.append(td);
    }
    tbody.append(tr);
  });
  table.append(tbody);
  sheetWrap.innerHTML = '';
  sheetWrap.append(table);
  applySheetRangeHighlight();
  renderSheetTabs();
  updateSheetFormulaBar();
}
function renderSlides() {
  const doc = activeDoc();
  if (slideService.normalizePresentation(doc)) persist();
  const slide = doc.slides[doc.current];
  if (state.selectedSlideObjectSlideId !== slide.id
    || !(state.selectedSlideObjectIds || []).some(id => slide.objects.some(item => item.id === id))) {
    state.selectedSlideObjectId = null;
    state.selectedSlideObjectIds = [];
    state.selectedSlideObjectSlideId = null;
  }
  slideWrap.replaceChildren();

  const workspace = document.createElement('div');
  workspace.className = 'slide-workspace';

  const navigator = document.createElement('nav');
  navigator.className = 'slide-navigator';
  navigator.setAttribute('aria-label', 'Slide navigation');

  const navigatorHeader = document.createElement('div');
  navigatorHeader.className = 'slide-navigator-header';
  const navigatorTitle = document.createElement('h2');
  navigatorTitle.textContent = t('slides.navigatorTitle');
  const slideCount = document.createElement('span');
  slideCount.className = 'slide-navigator-count';
  slideCount.textContent = String(doc.slides.length);
  navigatorHeader.append(navigatorTitle, slideCount);

  const addButton = document.createElement('button');
  addButton.type = 'button';
  addButton.className = 'slide-navigator-add';
  addButton.textContent = '+ ' + t('slides.addSlide');
  addButton.addEventListener('click', addSlide);

  const thumbnailList = document.createElement('ol');
  thumbnailList.className = 'slide-thumbnail-list';
  thumbnailList.setAttribute('aria-label', 'Presentation slides');

  doc.slides.forEach((item, index) => {
    const listItem = document.createElement('li');
    listItem.className = 'slide-thumbnail-item';

    const selectButton = document.createElement('button');
    selectButton.type = 'button';
    selectButton.className = 'slide-thumbnail';
    selectButton.setAttribute('aria-label', t('slides.selectSlide').replace('{number}', String(index + 1)).replace('{title}', item.title || 'Untitled slide'));
    if (index === doc.current) selectButton.setAttribute('aria-current', 'true');

    const preview = document.createElement('span');
    preview.className = 'slide-thumbnail-preview';
    preview.dataset.layout = item.layout || slideService.DEFAULT_SLIDE_LAYOUT;
    const previewTitle = document.createElement('span');
    previewTitle.className = 'slide-thumbnail-preview-title';
    previewTitle.textContent = item.title || `Slide ${index + 1}`;
    const previewBody = document.createElement('span');
    previewBody.className = 'slide-thumbnail-preview-body';
    previewBody.textContent = item.body || '';
    preview.append(previewTitle, previewBody);
    slideShapesRenderer.renderSlideShapes(preview, item.objects || [], { decorative: true });

    const caption = document.createElement('span');
    caption.className = 'slide-thumbnail-caption';
    caption.textContent = t('slides.slideNumber').replace('{number}', String(index + 1));
    selectButton.append(preview, caption);
    selectButton.addEventListener('click', () => {
      if (doc.current === index) return;
      doc.current = index;
      renderSlides();
      renderToolbar();
    });

    const reorder = document.createElement('div');
    reorder.className = 'slide-thumbnail-reorder';
    const moveUp = document.createElement('button');
    moveUp.type = 'button';
    moveUp.className = 'slide-reorder-button';
    moveUp.textContent = '↑';
    moveUp.title = t('slides.moveUp').replace('{number}', String(index + 1));
    moveUp.setAttribute('aria-label', moveUp.title);
    moveUp.disabled = index === 0;
    moveUp.addEventListener('click', () => reorderSlide(index, index - 1));

    const moveDown = document.createElement('button');
    moveDown.type = 'button';
    moveDown.className = 'slide-reorder-button';
    moveDown.textContent = '↓';
    moveDown.title = t('slides.moveDown').replace('{number}', String(index + 1));
    moveDown.setAttribute('aria-label', moveDown.title);
    moveDown.disabled = index === doc.slides.length - 1;
    moveDown.addEventListener('click', () => reorderSlide(index, index + 1));

    reorder.append(moveUp, moveDown);
    listItem.append(selectButton, reorder);
    thumbnailList.append(listItem);
  });

  navigator.append(navigatorHeader, addButton, thumbnailList);

  const main = document.createElement('section');
  main.className = 'slide-main';
  main.setAttribute('aria-label', t('slides.slideEditor'));

  const stage = document.createElement('div');
  stage.className = `slide-stage theme-${state.slideTheme}`;
  stage.dataset.layout = slide.layout || slideService.DEFAULT_SLIDE_LAYOUT;
  stage.style.fontFamily = slideTypography.fontFamilyStack(slide.fontFamily);

  const title = document.createElement('textarea');
  title.className = 'slide-title';
  title.value = slide.title || '';
  title.setAttribute('aria-label', 'Slide title');
  title.lang = state.proofingLanguage;

  const body = document.createElement('textarea');
  body.className = 'slide-body';
  body.value = slide.body || '';
  body.setAttribute('aria-label', 'Slide text');
  body.lang = state.proofingLanguage;

  title.addEventListener('input', () => {
    slide.title = title.value;
    persist();
    updateSlideThumbnail(doc.current, slide);
  });
  body.addEventListener('input', () => {
    slide.body = body.value;
    persist();
    updateSlideThumbnail(doc.current, slide);
  });
  stage.append(title, body);
  slideShapesRenderer.renderSlideShapes(stage, slide.objects || [], {
    selectedId: state.selectedSlideObjectId,
    selectedIds: state.selectedSlideObjectIds,
    onSelect: selectSlideShape,
    onTransform: updateSelectedSlideShape,
    label: t('slides.insertedShapes')
  });

  const controls = document.createElement('div');
  controls.className = 'slide-controls';
  const previous = document.createElement('button');
  previous.type = 'button';
  previous.textContent = '← Previous';
  previous.disabled = doc.current === 0;
  previous.onclick = () => {
    doc.current -= 1;
    renderSlides();
    renderToolbar();
  };
  const count = document.createElement('span');
  count.setAttribute('aria-live', 'polite');
  count.textContent = `Slide ${doc.current + 1} of ${doc.slides.length}`;
  const next = document.createElement('button');
  next.type = 'button';
  next.textContent = 'Next →';
  next.disabled = doc.current === doc.slides.length - 1;
  next.onclick = () => {
    doc.current += 1;
    renderSlides();
    renderToolbar();
  };
  const notesPanel = document.createElement('section');
  notesPanel.className = 'slide-notes';
  notesPanel.setAttribute('aria-label', t('slides.speakerNotes'));

  const notesHeader = document.createElement('div');
  notesHeader.className = 'slide-notes-header';
  const notesTitle = document.createElement('h2');
  notesTitle.textContent = t('slides.speakerNotes');
  const notesHint = document.createElement('p');
  notesHint.textContent = t('slides.speakerNotesHint');
  notesHeader.append(notesTitle, notesHint);

  const notesEditor = document.createElement('textarea');
  notesEditor.className = 'slide-notes-editor';
  notesEditor.rows = 4;
  notesEditor.value = slide.notes || '';
  notesEditor.placeholder = t('slides.speakerNotesPlaceholder');
  notesEditor.setAttribute('aria-label', t('slides.speakerNotes'));
  notesEditor.lang = state.proofingLanguage;
  let lastValidNotes = slide.notes || '';
  notesEditor.addEventListener('input', () => {
    const candidate = notesEditor.value;
    slide.notes = lastValidNotes;
    const previousBytes = slideService.speakerNotesByteLength(doc.slides);
    slide.notes = candidate;
    const candidateBytes = slideService.speakerNotesByteLength(doc.slides);
    if (candidateBytes > slideService.MAX_SPEAKER_NOTES_BYTES && candidateBytes > previousBytes) {
      slide.notes = lastValidNotes;
      notesEditor.value = lastValidNotes;
      setStatus('Speaker notes have reached the 1 MB local limit.');
      return;
    }
    lastValidNotes = candidate;
    persist();
  });
  notesPanel.append(notesHeader, notesEditor);

  controls.append(previous, count, next);
  main.append(stage);
  renderSlideObjectControls(slide, main);
  main.append(notesPanel, controls);
  workspace.append(navigator, main);
  slideWrap.append(workspace);
}
function addSlide() {
  const doc = activeDoc();
  slideService.normalizePresentation(doc);
  if (doc.slides.length >= slideService.MAX_SLIDES) {
    setStatus(`A presentation can contain up to ${slideService.MAX_SLIDES.toLocaleString()} slides.`);
    return;
  }
  const nextIndex = doc.current + 1;
  doc.slides.splice(nextIndex, 0, slideService.createSlide({
    title: `Slide ${doc.slides.length + 1}`,
    body: ''
  }));
  doc.current = nextIndex;
  renderSlides();
  renderToolbar();
  persist();
}
function duplicateSlide() {
  const doc = activeDoc();
  slideService.normalizePresentation(doc);
  if (doc.slides.length >= slideService.MAX_SLIDES) {
    setStatus(`A presentation can contain up to ${slideService.MAX_SLIDES.toLocaleString()} slides.`);
    return;
  }
  const nextIndex = doc.current + 1;
  doc.slides.splice(nextIndex, 0, slideService.duplicateSlide(doc.slides[doc.current]));
  doc.current = nextIndex;
  renderSlides();
  renderToolbar();
  persist();
}
function deleteSlide() {
  const doc = activeDoc();
  slideService.normalizePresentation(doc);
  try {
    doc.slides = slideService.deleteSlide(doc.slides, doc.current);
    doc.current = Math.min(doc.current, doc.slides.length - 1);
    renderSlides();
    renderToolbar();
    persist();
  } catch (error) {
    alert(error.message || 'A presentation needs at least one slide.');
  }
}
function presentSlides() {
  const doc = activeDoc();
  slideService.normalizePresentation(doc);
  if (!Array.isArray(doc.slides) || !doc.slides.length) return;
  let index = Math.max(0, Math.min(doc.current || 0, doc.slides.length - 1));
  const overlay = document.createElement('div');
  overlay.className = 'presentation-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Brightdesk Decks presentation');
  const stage = document.createElement('section');
  stage.className = 'presentation-slide';
  const title = document.createElement('h1');
  const body = document.createElement('p');
  const count = document.createElement('span');
  count.className = 'presentation-footer';
  const close = document.createElement('button');
  close.type = 'button'; close.className = 'presentation-close'; close.textContent = 'Exit presentation';
  const previous = document.createElement('button');
  previous.type = 'button'; previous.className = 'presentation-previous'; previous.textContent = 'Previous';
  const next = document.createElement('button');
  next.type = 'button'; next.className = 'presentation-next'; next.textContent = 'Next';
  const controls = document.createElement('nav');
  controls.className = 'presentation-controls';
  controls.setAttribute('aria-label', 'Presentation controls');
  controls.append(previous, count, next, close);
  stage.append(title, body);
  overlay.append(stage, controls);
  document.body.append(overlay);
  const closePresentation = () => {
    document.removeEventListener('keydown', onKey);
    overlay.remove();
    doc.current = index;
    persist();
    if (state.app === 'slides') { renderSlides(); renderToolbar(); }
  };
  const draw = () => {
    const slide = doc.slides[index];
    stage.dataset.layout = slide.layout || slideService.DEFAULT_SLIDE_LAYOUT;
    stage.className = 'presentation-slide theme-' + state.slideTheme;
    stage.style.fontFamily = slideTypography.fontFamilyStack(slide.fontFamily);
    title.textContent = slide.title || '';
    body.textContent = slide.body || '';
    stage.replaceChildren(title, body);
    if (Array.isArray(slide.objects) && slide.objects.length) {
      slideShapesRenderer.renderSlideShapes(stage, slide.objects, { decorative: true, label: t('slides.insertedShapes') });
    }
    count.textContent = 'Slide ' + (index + 1) + ' of ' + doc.slides.length;
    previous.disabled = index === 0;
    next.disabled = index >= doc.slides.length - 1;
  };
  const step = delta => { index = Math.max(0, Math.min(doc.slides.length - 1, index + delta)); draw(); };
  const onKey = event => {
    if (event.key === 'Escape') { event.preventDefault(); closePresentation(); }
    else if (event.key === 'ArrowRight' || event.key === 'PageDown') { event.preventDefault(); step(1); }
    else if (event.key === 'ArrowLeft' || event.key === 'PageUp') { event.preventDefault(); step(-1); }
    else if (event.key === 'Home') { event.preventDefault(); index = 0; draw(); }
    else if (event.key === 'End') { event.preventDefault(); index = doc.slides.length - 1; draw(); }
  };
  previous.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));
  close.addEventListener('click', closePresentation);
  overlay.addEventListener('click', event => {
    if (event.target === overlay || event.target === stage) step(1);
  });
  document.addEventListener('keydown', onKey);
  draw();
  close.focus();
}
function todoTasks() { return Array.isArray(activeDoc().tasks) ? activeDoc().tasks : (activeDoc().tasks = []); }
function saveTodoTasks() { const saved = persist(); const status = $('todo-status'); if (status) status.textContent = saved ? 'Saved on this device' : 'Could not save locally'; return saved; }
function replaceTodoTask(id, patch) {
  const tasks = todoTasks();
  const index = tasks.findIndex(task => task.id === id);
  if (index < 0) return;
  tasks[index] = window.BrightdeskTodoService.updateTask(tasks[index], patch);
  saveTodoTasks(); renderTodoWorkspace();
}
function renderTodoWorkspace() {
  const todoDocument = activeDoc();
  const todoContent = document.querySelector('.todo-content');
  const fontSelect = $('todo-font-family');
  if (todoContent) todoContent.style.fontFamily = todoTypography.fontFamilyStack(todoDocument?.fontFamily);
  if (fontSelect) fontSelect.value = todoTypography.getTodoFontFamily(todoDocument) || '';
  const view = state.todoView || 'my-day';
  const titles = { 'my-day': 'My Day', important: 'Important', planned: 'Planned', tasks: 'Tasks', completed: 'Completed' };
  const descriptions = { 'my-day': 'Focus on what you want to get done today.', important: 'Keep your most important tasks close.', planned: 'See tasks that have a due date.', tasks: 'Everything you still need to do.', completed: 'Look back at what you have finished.' };
  $('todo-view-title').textContent = titles[view] || 'Tasks';
  $('todo-view-description').textContent = descriptions[view] || descriptions.tasks;
  $('todo-search').value = state.todoQuery || '';
  document.querySelectorAll('[data-todo-view]').forEach(button => button.classList.toggle('active', button.dataset.todoView === view));
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
  const tasks = window.BrightdeskTodoService.filterTasks(todoTasks(), { view, query: state.todoQuery, today });
  $('todo-task-count').textContent = `${tasks.length} ${tasks.length === 1 ? 'task' : 'tasks'}`;
  const list = $('todo-task-list'); list.innerHTML = '';
  if (!tasks.length) {
    const empty = document.createElement('div'); empty.className = 'todo-empty';
    const heading = document.createElement('b'); heading.textContent = state.todoQuery ? 'No matching tasks' : (view === 'completed' ? 'Nothing completed yet' : 'All clear for now');
    const message = document.createElement('p'); message.textContent = state.todoQuery ? 'Try another search.' : (view === 'my-day' ? 'Add a task above to start your day.' : 'Tasks that match this view will appear here.');
    empty.append(heading, message); list.append(empty); return;
  }
  tasks.forEach(task => {
    const card = document.createElement('article'); card.className = 'todo-task-card'; card.setAttribute('role','listitem');
    const main = document.createElement('div'); main.className = 'todo-task-main';
    const check = document.createElement('input'); check.type = 'checkbox'; check.checked = task.completed; check.className = 'todo-complete'; check.setAttribute('aria-label', task.completed ? `Restore ${task.title}` : `Complete ${task.title}`);
    check.addEventListener('change', () => { const tasksNow = todoTasks(); const i = tasksNow.findIndex(item => item.id === task.id); if (i >= 0) { tasksNow[i] = window.BrightdeskTodoService.setCompleted(tasksNow[i], check.checked); saveTodoTasks(); renderTodoWorkspace(); } });
    const textWrap = document.createElement('div'); textWrap.className = 'todo-task-text';
    const title = document.createElement('b'); title.className = task.completed ? 'completed' : ''; title.textContent = task.title;
    textWrap.append(title);
    if (task.notes) { const notes = document.createElement('p'); notes.textContent = task.notes; textWrap.append(notes); }
    const meta = document.createElement('div'); meta.className = 'todo-task-meta';
    if (task.dueDate) { const due = document.createElement('span'); due.textContent = `Due ${new Date(`${task.dueDate}T12:00:00`).toLocaleDateString()}`; if (!task.completed && task.dueDate < today) due.classList.add('overdue'); meta.append(due); }
    if (task.priority !== 'normal') { const priority = document.createElement('span'); priority.className = `todo-priority ${task.priority}`; priority.textContent = `${task.priority[0].toUpperCase()}${task.priority.slice(1)} priority`; meta.append(priority); }
    if (task.myDay) { const day = document.createElement('span'); day.textContent = 'My Day'; meta.append(day); }
    if (meta.childNodes.length) textWrap.append(meta);
    main.append(check, textWrap); card.append(main);
    const actions = document.createElement('div'); actions.className = 'todo-task-actions';
    const important = document.createElement('button'); important.type = 'button'; important.className = task.important ? 'todo-icon-button selected' : 'todo-icon-button'; important.textContent = task.important ? '★' : '☆'; important.title = task.important ? 'Remove from Important' : 'Mark as Important'; important.setAttribute('aria-label', important.title); important.addEventListener('click', () => replaceTodoTask(task.id, { important: !task.important })); actions.append(important);
    const myDay = document.createElement('button'); myDay.type = 'button'; myDay.className = 'todo-icon-button'; myDay.textContent = task.myDay ? '−' : '+'; myDay.title = task.myDay ? 'Remove from My Day' : 'Add to My Day'; myDay.setAttribute('aria-label', myDay.title); myDay.addEventListener('click', () => replaceTodoTask(task.id, { myDay: !task.myDay })); actions.append(myDay);
    const edit = document.createElement('button'); edit.type = 'button'; edit.className = 'todo-text-button'; edit.textContent = 'Edit'; edit.addEventListener('click', () => { const form = card.querySelector('.todo-edit-form'); if (form) { form.hidden = !form.hidden; return; } const editForm = document.createElement('form'); editForm.className = 'todo-edit-form';
      const titleInput = document.createElement('input'); titleInput.type = 'text'; titleInput.maxLength = 240; titleInput.required = true; titleInput.value = task.title; titleInput.setAttribute('aria-label','Task title');
      const notesInput = document.createElement('textarea'); notesInput.value = task.notes || ''; notesInput.placeholder = 'Add notes'; notesInput.setAttribute('aria-label','Task notes');
      const dueInput = document.createElement('input'); dueInput.type = 'date'; dueInput.value = task.dueDate || ''; dueInput.setAttribute('aria-label','Due date');
      const priorityInput = document.createElement('select'); priorityInput.setAttribute('aria-label','Priority'); [['low','Low'],['normal','Normal'],['high','High']].forEach(([value,label]) => { const option = document.createElement('option'); option.value=value; option.textContent=label; priorityInput.append(option); }); priorityInput.value=task.priority;
      const save = document.createElement('button'); save.type='submit'; save.className='primary small-action'; save.textContent='Save'; const cancel = document.createElement('button'); cancel.type='button'; cancel.className='secondary small-action'; cancel.textContent='Cancel'; cancel.addEventListener('click',()=>editForm.remove());
      editForm.append(titleInput,notesInput,dueInput,priorityInput,save,cancel); editForm.addEventListener('submit',event=>{event.preventDefault();try{replaceTodoTask(task.id,{title:titleInput.value,notes:notesInput.value,dueDate:dueInput.value,priority:priorityInput.value});}catch(error){$('todo-status').textContent=error.message;}}); card.append(editForm); titleInput.focus(); }); actions.append(edit);
    const remove = document.createElement('button'); remove.type='button'; remove.className='todo-text-button danger'; remove.textContent='Delete'; remove.addEventListener('click',()=>{if(!window.confirm(`Delete “${task.title}”?`))return; activeDoc().tasks=window.BrightdeskTodoService.deleteTask(todoTasks(),task.id); saveTodoTasks(); renderTodoWorkspace();}); actions.append(remove);
    card.append(actions); list.append(card);
  });
}
function createTodoTask(event) {
  event.preventDefault();
  try {
    const input = $('todo-new-title');
    const task = window.BrightdeskTodoService.createTask({ title: input.value, myDay: state.todoView === 'my-day' });
    todoTasks().push(task); saveTodoTasks(); input.value = ''; renderTodoWorkspace(); input.focus();
  } catch (error) { $('todo-status').textContent = error.message; }
}

let selectedListId = null;
let listQuery = '';
let listStatusFilter = '';
function allLists() { const doc = activeDoc(); if (!Array.isArray(doc.lists)) doc.lists = []; return doc.lists; }
function currentList() { return allLists().find(list => list.id === selectedListId) || null; }
function saveLists() { const saved = persist(); const status = $('lists-status'); if (status) status.textContent = saved ? 'Saved on this device' : 'Could not save locally'; return saved; }
function renderListsWorkspace() {
  const lists = allLists();
  if (!selectedListId || !lists.some(list => list.id === selectedListId)) selectedListId = lists[0]?.id || null;
  const sidebar = $('lists-sidebar-items'); sidebar.innerHTML = '';
  lists.forEach(list => {
    const button = document.createElement('button'); button.type = 'button'; button.className = 'lists-side-item' + (list.id === selectedListId ? ' active' : '');
    button.textContent = list.title; button.addEventListener('click', () => { selectedListId = list.id; renderListsWorkspace(); }); sidebar.append(button);
  });
  const list = currentList();
  $('lists-empty').hidden = Boolean(list);
  $('lists-detail').hidden = !list;
  if (!list) { $('lists-title').textContent = 'Your lists'; $('lists-record-count').textContent = '0 records'; return; }
  $('lists-title').textContent = list.title;
  $('lists-description').textContent = list.description || 'Keep your records organised in one place.';
  const filtered = window.BrightdeskListsService.filterItems(list, { query: listQuery, status: listStatusFilter });
  $('lists-record-count').textContent = `${filtered.length} of ${list.items.length} records`;
  const table = $('lists-table'); table.innerHTML = '';
  const head = document.createElement('thead'), headRow = document.createElement('tr');
  list.columns.forEach(column => { const th = document.createElement('th'); th.textContent = column.name; headRow.append(th); });
  const actionsHead = document.createElement('th'); actionsHead.textContent = 'Actions'; headRow.append(actionsHead); head.append(headRow); table.append(head);
  const body = document.createElement('tbody');
  filtered.forEach(item => {
    const tr = document.createElement('tr');
    list.columns.forEach(column => { const td = document.createElement('td'); td.textContent = item.values[column.id] || '—'; tr.append(td); });
    const actions = document.createElement('td');
    const edit = document.createElement('button'); edit.type='button'; edit.className='lists-row-action'; edit.textContent='Edit'; edit.addEventListener('click',()=>openListRecordForm(item)); actions.append(edit);
    const remove = document.createElement('button'); remove.type='button'; remove.className='lists-row-action danger'; remove.textContent='Delete'; remove.addEventListener('click',()=>{if(!confirm('Delete this record?'))return;const next=window.BrightdeskListsService.deleteItem(list,item.id);replaceCurrentList(next);}); actions.append(remove);
    tr.append(actions); body.append(tr);
  });
  if (!filtered.length) { const tr=document.createElement('tr'),td=document.createElement('td'); td.colSpan=list.columns.length+1; td.className='lists-no-records'; td.textContent=listQuery||listStatusFilter?'No records match these filters.':'No records yet. Add your first record above.'; tr.append(td); body.append(tr); }
  table.append(body);
  const columnSelect=$('lists-sort-column'); columnSelect.innerHTML='';
  list.columns.forEach(column=>{const option=document.createElement('option');option.value=column.id;option.textContent=column.name;columnSelect.append(option);});
}
function replaceCurrentList(next) { const lists=allLists(),i=lists.findIndex(item=>item.id===next.id); if(i>=0)lists[i]=next; saveLists(); renderListsWorkspace(); }
function createBrightdeskList(event) {
  event.preventDefault();
  try { const title=$('lists-new-name').value; const description=$('lists-new-description').value; const list=window.BrightdeskListsService.createList({title,description}); allLists().push(list); selectedListId=list.id; $('lists-new-list-form').reset(); saveLists(); renderListsWorkspace(); }
  catch(error) { $('lists-status').textContent=error.message; }
}
function openListRecordForm(item=null) {
  const list=currentList(); if(!list)return;
  const form=$('lists-record-form'); form.innerHTML='';
  list.columns.forEach(column=>{
    const label=document.createElement('label'); label.className='lists-field'; label.textContent=column.name;
    let input;
    if(column.type==='choice'){input=document.createElement('select');(column.options||[]).forEach(value=>{const option=document.createElement('option');option.value=value;option.textContent=value;input.append(option);});}
    else {input=document.createElement('input');input.type=column.type==='date'?'date':'text';}
    input.name=column.id; input.value=item?.values?.[column.id]||''; if(column.required)input.required=true; label.append(input); form.append(label);
  });
  const save=document.createElement('button');save.type='submit';save.className='primary';save.textContent=item?'Save changes':'Add record';form.append(save);
  const cancel=document.createElement('button');cancel.type='button';cancel.className='secondary';cancel.textContent='Cancel';cancel.addEventListener('click',()=>{form.hidden=true;});form.append(cancel);
  form.dataset.itemId=item?.id||'';form.hidden=false;
}
function saveListRecord(event) {
  event.preventDefault();const list=currentList();if(!list)return;
  try { const values={};list.columns.forEach(column=>{values[column.id]=$('lists-record-form').elements.namedItem(column.id)?.value||'';});
    const itemId=$('lists-record-form').dataset.itemId;
    const next=itemId?window.BrightdeskListsService.updateItem(list,itemId,{values}):window.BrightdeskListsService.addItem(list,{values});
    $('lists-record-form').hidden=true;replaceCurrentList(next);
  } catch(error) {$('lists-status').textContent=error.message;}
}
function addBrightdeskListColumn(event) {
  event.preventDefault();const list=currentList();if(!list)return;
  try { const name=$('lists-column-name').value;const type=$('lists-column-type').value;const options=$('lists-column-options').value.split(',').map(v=>v.trim()).filter(Boolean);
    const next=window.BrightdeskListsService.addColumn(list,{name,type,options});$('lists-column-form').reset();replaceCurrentList(next);
  } catch(error) {$('lists-status').textContent=error.message;}
}
function renameCurrentList() { const list=currentList();if(!list)return;const title=prompt('List name',list.title);if(title===null)return;try{replaceCurrentList(window.BrightdeskListsService.renameList(list,title));}catch(error){$('lists-status').textContent=error.message;} }
function deleteCurrentList() { const list=currentList();if(!list||!confirm(`Delete the list “${list.title}” and all its records?`))return;const lists=allLists();activeDoc().lists=lists.filter(item=>item.id!==list.id);selectedListId=null;saveLists();renderListsWorkspace(); }

function renderGenericWorkspace() {
  const doc = activeDoc();
  editor.hidden = false; sheetWrap.hidden = true; slideWrap.hidden = true; notesWrap.hidden = true;
  editor.contentEditable = 'true';
  editor.innerHTML = safeHtml(doc.html || `<h2>${escapeHtml(genericConfigs[state.app]?.heading || state.app)}</h2><p>${escapeHtml(genericConfigs[state.app]?.desc || 'Work locally in Brightdesk.')}</p><p></p>`);
  editor.oninput = () => { doc.html = editor.innerHTML; persist(); };
}

function renderAppManager() {
  const grid = $('app-manager-grid'); grid.innerHTML = '';
  const homeView = state.view === 'home';
  $('manager-title').textContent = homeView ? t('home.productsTitle') : (state.setupComplete ? t('manager.manageTitle') : t('manager.chooseTitle'));
  $('manager-description').textContent = homeView ? t('home.productsDescription') : (state.setupComplete ? t('manager.manageDesc') : t('manager.chooseDesc'));
  $('manager-note').textContent = t('manager.note');
  $('finish-app-setup').textContent = state.setupComplete ? t('manager.done') : t('manager.installSelected');
  catalog.forEach(item => {
    const canInstall = item.availability === 'available';
    const selected = state.firstRunSelection.has(item.id);
    const isInstalled = installedApp(item.id);
    const card = document.createElement('article'); card.className = 'app-card'; card.dataset.appId = item.id;
    const header = document.createElement('div'); header.className = 'app-card-header';
    const icon = document.createElement('img'); icon.className = 'app-icon-image app-card-app-icon'; icon.src = appIconPath(item); icon.alt = `${item.name} icon`; icon.width = 48; icon.height = 48;
    const heading = document.createElement('div'); heading.className = 'app-card-heading';
    const name = document.createElement('b'); name.textContent = item.name;
    const subtitle = document.createElement('small'); subtitle.textContent = item.subtitle;
    const stateChip = document.createElement('span'); stateChip.className = `app-status-chip ${!canInstall ? 'development' : (isInstalled ? 'installed' : 'available')}`;
    stateChip.textContent = !canInstall ? 'In development' : t(isInstalled ? 'manager.inWorkspace' : 'manager.notInstalled');
    heading.append(name, subtitle, stateChip);
    const menuWrap = document.createElement('div'); menuWrap.className = 'app-card-menu-wrap';
    const menuTrigger = document.createElement('button'); menuTrigger.type = 'button'; menuTrigger.className = 'app-card-menu-trigger'; menuTrigger.title = 'Product settings'; menuTrigger.setAttribute('aria-label', `More options for ${item.name}`); menuTrigger.setAttribute('aria-haspopup', 'menu'); menuTrigger.setAttribute('aria-expanded', 'false');
    const menuIcon = document.createElement('img'); menuIcon.src = 'assets/icons/more.svg'; menuIcon.alt = ''; menuIcon.setAttribute('aria-hidden', 'true'); menuTrigger.append(menuIcon);
    const menu = document.createElement('div'); menu.className = 'app-card-menu'; menu.setAttribute('role', 'menu'); menu.hidden = true;
    const hiddenFromSidebar = state.hiddenProducts.includes(item.id);
    const visibilityAction = document.createElement('button'); visibilityAction.type = 'button'; visibilityAction.className = 'app-card-menu-item'; visibilityAction.setAttribute('role', 'menuitemcheckbox'); visibilityAction.setAttribute('aria-checked', String(!hiddenFromSidebar)); visibilityAction.textContent = hiddenFromSidebar ? 'Show in Switch product' : 'Hide from Switch product'; visibilityAction.disabled = !isInstalled;
    visibilityAction.addEventListener('click', () => {
      if (!isInstalled) return;
      state.hiddenProducts = setProductVisibility(state.hiddenProducts, state.installedApps, item.id, !hiddenFromSidebar);
      saveAppSetup(); render();
    });
    menu.append(visibilityAction);
    menuTrigger.addEventListener('click', () => {
      const shouldOpen = menu.hidden;
      document.querySelectorAll('.app-card-menu').forEach(openMenu => { openMenu.hidden = true; openMenu.closest('.app-card-menu-wrap')?.querySelector('.app-card-menu-trigger')?.setAttribute('aria-expanded', 'false'); });
      menu.hidden = !shouldOpen;
      menuTrigger.setAttribute('aria-expanded', String(shouldOpen));
    });
    menuWrap.append(menuTrigger, menu); header.append(icon, heading, menuWrap);
    const description = document.createElement('p'); description.textContent = item.description;
    const footer = document.createElement('div'); footer.className = 'app-card-footer app-card-actions';
    const version = document.createElement('span'); version.className = 'module-version'; version.textContent = `Module ${item.moduleVersion}`;
    footer.append(version);
    if (!canInstall) {
      const comingSoon = document.createElement('span'); comingSoon.className = 'app-state'; comingSoon.textContent = 'In development'; footer.append(comingSoon);
    } else if (!state.setupComplete) {
      const label = document.createElement('label'); label.className = 'app-select-label';
      const check = document.createElement('input'); check.type = 'checkbox'; check.checked = selected; check.addEventListener('change', () => {
        if (check.checked) state.firstRunSelection.add(item.id); else state.firstRunSelection.delete(item.id);
        renderAppManager();
      });
      label.append(check, document.createTextNode(` ${t('manager.includeApp')}`)); footer.append(label);
    } else {
      if (isInstalled) {
        const open = document.createElement('button'); open.className = 'primary small-action app-install-action';
        open.textContent = 'Open'; open.setAttribute('aria-label', `Open ${item.name}`);
        open.addEventListener('click', async () => {
          try { await window.brightdesk.openApplication(item.id); }
          catch (error) { alert(error.message || `Could not open ${item.name}.`); }
        }); footer.append(open);
      }
      const action = document.createElement('button'); action.className = isInstalled ? 'secondary small-action app-install-action' : 'primary small-action app-install-action';
      action.textContent = t(isInstalled ? 'manager.remove' : 'manager.install');
      action.setAttribute('aria-label', `${t(isInstalled ? 'manager.remove' : 'manager.install')} ${item.name}`);
      action.addEventListener('click', () => toggleAppInstall(item.id)); footer.append(action);
    }
    card.append(header, description, footer); grid.append(card);
  });
}
function toggleAppInstall(id) {
  if (!installableCatalog.some(item => item.id === id) || launchAppId) return;
  if (installedApp(id)) {
    const product = catalog.find(item => item.id === id);
    if (!window.confirm(`Remove ${product?.name || 'this product'} from the Suite? This only changes which bundled workspaces are available here. Its files and documents remain on this device.`)) return;
    const selection = removeAppSelection(
      state.installedApps,
      state.hiddenProducts,
      id,
      state.app,
      installableCatalog.map(item => item.id)
    );
    state.installedApps = selection.installedApps;
    state.hiddenProducts = selection.hiddenProducts;
    if (state.app === id) {
      state.app = selection.activeAppId;
      state.ribbonTab = 'home';
      if (!state.app) {
        state.view = 'home';
        state.focusMode = false;
      }
    }
  } else { state.installedApps.push(id); }
  saveAppSetup(); render();
}
function completeAppSetup() {
  const selected = [...state.firstRunSelection].filter(id => installableCatalog.some(item => item.id === id));
  state.installedApps = selected;
  state.setupComplete = true;
  state.app = selected[0] || null;
  state.view = 'home';
  saveAppSetup(); render();
}

function installedPack(code) { return state.installedLanguagePacks.find(pack => pack.code === code) || null; }
function proofingPack() { return installedPack(state.proofingLanguage) || installedPack(state.displayLanguage) || installedPack('en-AU'); }
function updateDocumentLanguage() {
  const lang = state.proofingLanguage || state.displayLanguage || 'en-AU';
  editor.lang = lang; $('notes-editor').lang = lang;
  sheetWrap.querySelectorAll('input').forEach(input => { input.lang = lang; });
  slideWrap.querySelectorAll('textarea').forEach(input => { input.lang = lang; });
}
function syncAppNavigation() {
  const host = $('dynamic-app-nav'); if (!host) return;
  host.innerHTML = '';
  const navigationProducts = getNavigationProducts(installableCatalog, state.installedApps, state.hiddenProducts, launchAppId, window.brightdesk.suiteLaunchedProduct);
  navigationProducts.forEach(item => {
    const button=document.createElement('button'); button.type='button'; button.className='nav'; button.dataset.app=item.id;
    const icon=document.createElement('img'); icon.className='app-icon-image'; icon.src=appIconPath(item); icon.alt=''; icon.setAttribute('aria-hidden','true');
    const label=document.createElement('span'); const name=document.createElement('b'); name.textContent=t(`apps.${item.id}`); const sub=document.createElement('small'); sub.textContent=item.subtitle;
    label.append(name,sub); button.append(icon,label);
    button.addEventListener('click', async () => {
      try { await window.brightdesk.openApplication(item.id); }
      catch (error) { alert(error.message || `Could not open ${item.name}.`); }
    });
    host.append(button);
  });
}

async function refreshLanguageData() {
  const data = await window.brightdesk.listLanguagePacks();
  state.languageCatalog = data.available || [];
  state.installedLanguagePacks = data.installed || [];
  state.spellCheckerLanguages = data.spellCheckerLanguages || [];
  state.usesNativeMacSpellChecker = data.usesNativeMacSpellChecker === true;
  if (!installedPack(state.displayLanguage)) state.displayLanguage = 'en-AU';
  if (!installedPack(state.proofingLanguage)) state.proofingLanguage = state.displayLanguage;
  window.BrightdeskI18n.setPacks(state.installedLanguagePacks, state.displayLanguage);
  updateDocumentLanguage();
  try { await window.brightdesk.setProofingLanguage(state.proofingLanguage); } catch (error) { console.warn('Could not configure the proofing dictionary.', error); }
  localStorage.setItem('brightdesk-display-language', state.displayLanguage);
  localStorage.setItem('brightdesk-proofing-language', state.proofingLanguage);
}
function languageCard(pack, installed) {
  const card = document.createElement('article'); card.className = 'app-card language-card';
  const header = document.createElement('div'); header.className = 'app-card-header';
  const icon = document.createElement('span'); icon.className = 'language-code-mark'; icon.textContent = pack.code.split('-')[0].toUpperCase();
  const heading = document.createElement('div'); heading.className = 'app-card-heading';
  const name = document.createElement('b'); name.textContent = pack.name;
  const subtitle = document.createElement('small'); subtitle.textContent = `${pack.nativeName} · ${pack.code}`;
  heading.append(name, subtitle); header.append(icon, heading);
  const description = document.createElement('p'); description.textContent = installed ? t('language.installed') : t('language.install');
  const footer = document.createElement('div'); footer.className = 'app-card-footer';
  const stateLabel = document.createElement('span'); stateLabel.className = installed ? 'app-state installed' : 'app-state';
  stateLabel.textContent = pack.code === 'en-AU' ? 'Default · protected' : (installed ? 'Installed · protected' : ''); footer.append(stateLabel);
  if (installed) {
    // Installed language resources are bundled catalogue data and remain read-only.
  } else {
    const install = document.createElement('button'); install.className = 'primary small-action'; install.textContent = t('language.install');
    install.addEventListener('click', () => installLanguagePack(pack.code)); footer.append(install);
  }
  card.append(header, description, footer); return card;
}
function renderLanguageManager() {
  const installedGrid = $('installed-language-grid'), availableGrid = $('available-language-grid');
  installedGrid.innerHTML = ''; availableGrid.innerHTML = '';
  const display = $('display-language'), proofing = $('proofing-language');
  display.innerHTML = ''; proofing.innerHTML = '';
  const displayPlaceholder = document.createElement('option'); displayPlaceholder.value = ''; displayPlaceholder.textContent = t('language.selectDisplay'); display.append(displayPlaceholder);
  const proofingPlaceholder = document.createElement('option'); proofingPlaceholder.value = ''; proofingPlaceholder.textContent = t('language.selectProofing'); proofing.append(proofingPlaceholder);
  for (const pack of state.installedLanguagePacks) {
    const displayOption = document.createElement('option'); displayOption.value = pack.code; displayOption.textContent = `${pack.nativeName} (${pack.code})`; display.append(displayOption);
    const proofingOption = document.createElement('option'); proofingOption.value = pack.code; proofingOption.textContent = `${pack.nativeName} (${pack.code})`; proofing.append(proofingOption);
    installedGrid.append(languageCard(pack, true));
  }
  display.value = state.displayLanguage; proofing.value = state.proofingLanguage;
  const installedCodes = new Set(state.installedLanguagePacks.map(pack => pack.code));
  state.languageCatalog.filter(pack => !installedCodes.has(pack.code)).forEach(pack => availableGrid.append(languageCard(pack, false)));
  if (!availableGrid.children.length) {
    const empty = document.createElement('p'); empty.className = 'language-empty'; empty.textContent = t('language.allInstalled'); availableGrid.append(empty);
  }
  $('proofing-status').textContent = state.usesNativeMacSpellChecker ? t('language.proofingNative') : (state.spellCheckerLanguages.includes(proofingPack()?.proofingCode || state.proofingLanguage) ? t('language.proofingSupported') : t('language.proofingUnavailable'));
  window.BrightdeskI18n.localizeStaticElements($('language-manager'));
  renderDictionaryManager();
}
async function refreshDictionaries() {
  const [installed, catalogue] = await Promise.all([
    window.brightdesk.listDictionaries(),
    window.brightdesk.listDictionaryCatalogue()
  ]);
  state.installedDictionaries = installed;
  state.dictionaryCatalogue = catalogue;
  if (!state.installedDictionaries.some(item => item.locale === state.selectedDictionary)) {
    const matching = state.installedDictionaries.find(item => item.locale.toLowerCase() === state.proofingLanguage.toLowerCase());
    state.selectedDictionary = matching?.locale || state.installedDictionaries[0]?.locale || '';
  }
  localStorage.setItem('brightdesk-selected-dictionary', state.selectedDictionary);
}
function renderDictionaryManager() {
  const grid = $('installed-dictionary-grid');
  const select = $('proofing-dictionary');
  if (!grid || !select) return;
  grid.innerHTML = ''; select.innerHTML = '';
  const placeholder = document.createElement('option'); placeholder.value = '';
  placeholder.textContent = state.installedDictionaries.length ? 'Choose a spelling dictionary' : 'No dictionaries installed';
  select.append(placeholder);
  for (const item of state.installedDictionaries) {
    const option = document.createElement('option'); option.value = item.locale;
    option.textContent = `${item.nativeName} (${item.locale})`; select.append(option);
    const card = document.createElement('article'); card.className = 'app-card language-card';
    const header = document.createElement('div'); header.className = 'app-card-header';
    const mark = document.createElement('span'); mark.className = 'language-code-mark'; mark.textContent = item.locale.split('-')[0].toUpperCase();
    const heading = document.createElement('div'); heading.className = 'app-card-heading';
    const name = document.createElement('b'); name.textContent = item.name;
    const subtitle = document.createElement('small'); subtitle.textContent = `${item.nativeName} · ${item.locale}`;
    heading.append(name, subtitle); header.append(mark, heading);
    const description = document.createElement('p'); description.textContent = `Licence: ${item.license} · Engine: ${item.engine}`;
    const source = document.createElement('small'); source.className = 'dictionary-source'; source.textContent = `Verified local pack · provenance revision ${item.upstreamRevision || 'recorded'}`;
    const footer = document.createElement('div'); footer.className = 'app-card-footer';
    const status = document.createElement('span'); status.className = 'app-state installed'; status.textContent = 'Installed · protected'; footer.append(status);
    card.append(header, description, source, footer); grid.append(card);
  }
  select.value = state.selectedDictionary;
  $('dictionary-status').textContent = state.installedDictionaries.length
    ? `${state.installedDictionaries.length} spelling dictionary/dictionaries installed. The built-in OS spell checker remains available too.`
    : 'No separate dictionaries installed yet. Approved packs will appear here after Brightdesk publishes and verifies them. The built-in operating-system spell checker remains available.';
  renderAvailableDictionaryCatalogue();
  renderToolbar();
}

function renderAvailableDictionaryCatalogue() {
  const grid = $('available-dictionary-grid');
  const search = $('dictionary-search');
  const count = $('dictionary-catalogue-count');
  if (!grid || !search || !count) return;
  const query = search.value.trim().toLocaleLowerCase();
  const matching = state.dictionaryCatalogue.filter(item =>
    `${item.name} ${item.nativeName} ${item.locale} ${item.license}`.toLocaleLowerCase().includes(query)
  );
  const visible = query ? matching.slice(0, 30) : matching.slice(0, 18);
  grid.innerHTML = '';
  count.textContent = query
    ? `${matching.length} matching dictionaries${matching.length > visible.length ? ` · showing first ${visible.length}` : ''}`
    : `Showing ${visible.length} of ${matching.length} dictionaries. Search to find more.`;

  for (const item of visible) {
    const card = document.createElement('article'); card.className = 'app-card language-card';
    const header = document.createElement('div'); header.className = 'app-card-header';
    const mark = document.createElement('span'); mark.className = 'language-code-mark'; mark.textContent = item.locale.split('-')[0].toUpperCase();
    const heading = document.createElement('div'); heading.className = 'app-card-heading';
    const name = document.createElement('b'); name.textContent = item.name;
    const subtitle = document.createElement('small'); subtitle.textContent = `${item.nativeName} · ${item.locale}`;
    heading.append(name, subtitle); header.append(mark, heading);
    const available = item.downloadAvailable === true;
    const description = document.createElement('p');
    description.textContent = item.installed
      ? `Licence: ${item.license} · Verified installed pack`
      : available
        ? `Licence: ${item.license} · Official Brightdesk pack verified`
        : `Licence: ${item.license} · Compatibility and redistribution review pending`;
    const source = document.createElement('small'); source.className = 'dictionary-source';
    source.textContent = item.installed
      ? `Verified local pack · provenance revision ${item.upstreamRevision.slice(0, 8)}`
      : available
        ? 'Official Brightdesk resource pack'
        : `Brightdesk official pack: not yet published · provenance record ${item.upstream}@${item.upstreamRevision.slice(0, 8)}`;
    const footer = document.createElement('div'); footer.className = 'app-card-footer';
    const status = document.createElement('span'); status.className = item.installed ? 'app-state installed' : 'app-state';
    status.textContent = item.installed ? 'Installed' : available ? 'Available' : 'Not yet available'; footer.append(status);
    const install = document.createElement('button');
    install.className = item.installed || !available ? 'secondary small-action' : 'primary small-action';
    install.textContent = item.installed ? 'Installed' : available ? 'Install' : 'Coming later';
    install.disabled = item.installed || !available; install.dataset.dictionaryId = item.id;
    if (available && !item.installed) install.addEventListener('click', () => installCatalogueDictionary(item.id));
    footer.append(install);
    card.append(header, description, source, footer); grid.append(card);
  }
  if (!visible.length) {
    const empty = document.createElement('p'); empty.className = 'language-empty'; empty.textContent = 'No dictionaries match that search.'; grid.append(empty);
  }
}

async function installCatalogueDictionary(id) {
  const item = state.dictionaryCatalogue.find(entry => entry.id === id);
  if (!item) { $('dictionary-status').textContent = 'That dictionary is not available in the catalogue.'; return; }
  if (!item.downloadAvailable) { $('dictionary-status').textContent = 'This pack is not built, licence-cleared and published by Brightdesk yet. Direct third-party downloads are disabled.'; return; }
  const button = [...document.querySelectorAll('#available-dictionary-grid button')].find(element => element.dataset.dictionaryId === id);
  if (button) { button.disabled = true; button.textContent = 'Installing…'; }
  $('dictionary-status').textContent = `Downloading ${item.name} (${item.locale}) from official Brightdesk resources…`;
  try {
    const result = await window.brightdesk.installCatalogueDictionary(id);
    await refreshDictionaries(); render();
    $('dictionary-status').textContent = `${result.name} (${result.locale}) installed. Original licence retained: ${result.license}.`;
  } catch (error) {
    if (button) { button.disabled = false; button.textContent = 'Install'; }
    $('dictionary-status').textContent = `Could not install ${item.locale}: ${error.message}`;
  }
}
function currentDocumentText() {
  if (state.app === 'pages') return editor.innerText || '';
  if (state.app === 'notes') return $('notes-editor').value || '';
  if (state.app === 'slides') return (activeDoc().slides || []).map(slide => `${slide.title || ''}\n${slide.body || ''}`).join('\n');
  if (state.app === 'sheets') return (activeDoc().cells || []).flat().filter(value => !String(value ?? '').startsWith('=')).map(value => String(value ?? '')).join('\n');
  return '';
}
async function checkCurrentDocumentSpelling() {
  const locale = state.selectedDictionary;
  if (!locale) { $('dictionary-status').textContent = 'Choose or install a spelling dictionary first.'; return; }
  try {
    const result = await window.brightdesk.checkSpelling({ locale, text: currentDocumentText() });
    const issues = result.misspellings || [];
    $('dictionary-status').textContent = issues.length
      ? `${issues.length} possible misspelling(s) found using ${locale}.`
      : `No possible misspellings found using ${locale}.`;
    if (!issues.length) { alert(`Spelling check complete. No possible misspellings were found using ${locale}.`); return; }
    const lines = issues.slice(0, 40).map(item => `${item.word} (${item.occurrences})${item.suggestions.length ? ` — Suggestions: ${item.suggestions.join(', ')}` : ''}`);
    const extra = issues.length > 40 ? `\n…and ${issues.length - 40} more.` : '';
    const capped = result.truncated ? '\nOnly the first 200 unique words are shown.' : '';
    alert(`Possible spelling issues (${locale}):\n\n${lines.join('\n')}${extra}${capped}\n\nThis check reports suggestions only; it does not change your document.`);
  } catch (error) { $('dictionary-status').textContent = `Spell check failed: ${error.message}`; }
}
async function openLanguageManager() {
  state.view = 'languages';
  try { await refreshLanguageData(); await refreshDictionaries(); } catch (error) { console.error(error); $('language-status').textContent = error.message; }
  render();
}
async function installLanguagePack(code) {
  try {
    await window.brightdesk.installLanguagePack(code);
    await refreshLanguageData(); render(); $('language-status').textContent = t('language.packInstalled');
  } catch (error) { $('language-status').textContent = error.message; }
}
async function changeDisplayLanguage(code) {
  if (!installedPack(code)) return;
  state.displayLanguage = code; localStorage.setItem('brightdesk-display-language', code);
  window.BrightdeskI18n.setPacks(state.installedLanguagePacks, code);
  render();
}
async function changeProofingLanguage(code) {
  if (!installedPack(code)) return;
  state.proofingLanguage = code; localStorage.setItem('brightdesk-proofing-language', code); updateDocumentLanguage();
  const languageBase = code.split('-')[0].toLowerCase();
  const matchingDictionary = state.installedDictionaries.find(item => item.locale.toLowerCase() === code.toLowerCase()) ||
    state.installedDictionaries.find(item => item.locale.split('-')[0].toLowerCase() === languageBase);
  state.selectedDictionary = matchingDictionary ? matchingDictionary.locale : '';
  localStorage.setItem('brightdesk-selected-dictionary', state.selectedDictionary);
  const dictionarySelect = $('proofing-dictionary');
  if (dictionarySelect) dictionarySelect.value = state.selectedDictionary;
  try {
    const result = await window.brightdesk.setProofingLanguage(code);
    $('proofing-status').textContent = state.usesNativeMacSpellChecker ? t('language.proofingNative') : (result?.supported ? t('language.proofingSupported') : t('language.proofingUnavailable'));
  } catch (error) { $('proofing-status').textContent = error.message; }
}

function render() {
  applyPagesTheme();
  window.BrightdeskI18n.localizeStaticElements();
  document.querySelectorAll('.nav[data-app]').forEach(btn => {
    const appId = btn.dataset.app;
    const name = btn.querySelector('b'); if (name) name.textContent = t(`apps.${appId}`);
  });
  const home = state.view === 'home';
  document.body.classList.toggle('suite-home', home);
  const manager = state.view === 'manager';
  const files = state.view === 'files';
  const languages = state.view === 'languages';
  const suitePage = home || manager || files;
  document.body.classList.toggle('suite-navigation', suitePage && !launchAppId);
  $('sidebar-section-label').textContent = languages ? t('sidebar.settings') : (suitePage ? t('sidebar.workspace') : t('sidebar.yourApps'));
  $('sidebar-section-label').hidden = Boolean(launchAppId);
  $('home-nav').hidden = !suitePage || Boolean(launchAppId);
  $('app-centre-nav').hidden = !suitePage || Boolean(launchAppId);
  $('files-nav').hidden = !suitePage || Boolean(launchAppId);
  $('home-nav').classList.toggle('active', home);
  $('app-centre-nav').classList.toggle('active', manager);
  $('files-nav').classList.toggle('active', files);
  $('home-nav').setAttribute('aria-current', home ? 'page' : 'false');
  $('app-centre-nav').setAttribute('aria-current', manager ? 'page' : 'false');
  $('files-nav').setAttribute('aria-current', files ? 'page' : 'false');
  $('dynamic-app-nav').hidden = suitePage || languages;
  $('app-manager').hidden = !(home || manager);
  $('app-manager').classList.toggle('home-view', home);
  $('app-manager').querySelector('.settings-toolbar').hidden = home;
  $('app-manager').querySelector('.manager-bottom').hidden = home;
  $('files-manager').hidden = !files;
  $('language-manager').hidden = !languages;
  $('workspace').hidden = suitePage || files || languages;
  $('sheet-formula-bar').hidden = state.app !== 'sheets' || suitePage || files || languages;
  $('sheet-tabs').hidden = state.app !== 'sheets' || suitePage || files || languages;
  $('sheet-status-bar').hidden = state.app !== 'sheets' || suitePage || files || languages;
  const pagesEditorLayout = document.querySelector('.pages-editor-layout');
  if (pagesEditorLayout) pagesEditorLayout.hidden = state.app !== 'pages';
  $('pages-ribbon-utility-bar').hidden = state.app !== 'pages' || suitePage || files || languages;
  $('pages-file-backstage').hidden = state.app !== 'pages' || suitePage || files || languages || !state.fileBackstageOpen;
  $('workspace').classList.toggle('pages-file-open', state.app === 'pages' && state.fileBackstageOpen);
  $('welcome').hidden = suitePage || files || languages || ['todo','lists','forms','planner','database','loop'].includes(state.app);
  $('app-title').textContent = home ? t('home.title') : (manager ? t('sidebar.applications') : (files ? 'Files' : (languages ? t('language.title') : (catalog.find(item => item.id === state.app)?.name || state.app))));
  $('top-actions').hidden = languages;
  $('save-status').hidden = suitePage || files || languages;
  $('open-button').hidden = suitePage || files || languages;
  $('save-project').hidden = suitePage || files || languages;
  if (home || manager) {
    $('save-status').textContent = home ? t('home.title') : t('manager.manageTitle');
    renderAppManager();
  } else if (files) {
    $('save-status').textContent = t('files.title');
  } else if (languages) {
    $('save-status').textContent = t('language.title'); renderLanguageManager();
  } else {
    const configKey = state.app;
    const coreWelcome = ['pages','sheets','slides','notes'].includes(configKey); $('welcome-title').textContent = coreWelcome ? t(`welcome.${configKey}Heading`) : (genericConfigs[configKey]?.heading || configKey); $('welcome-desc').textContent = coreWelcome ? t(`welcome.${configKey}Desc`) : (genericConfigs[configKey]?.desc || '');
    editor.setAttribute('data-placeholder', t('common.startTyping'));
    const doc = activeDoc();
    $('doc-title').value = doc.title || defaults[state.app].title;
    const isTodo = state.app === 'todo';
    const isLists = state.app === 'lists';
    const isForms = state.app === 'forms';
    const isPlanner = state.app === 'planner';
    const isDatabase = state.app === 'database';
    const isWorkspace = state.app === 'loop';
    const isNotes = state.app === 'notes';
    $('todo-wrap').hidden = !isTodo; $('lists-wrap').hidden = !isLists; $('forms-wrap').hidden = !isForms; $('planner-wrap').hidden = !isPlanner; $('database-wrap').hidden = !isDatabase; $('workspace-app-wrap').hidden = !isWorkspace;
    $('open-button').hidden = isTodo || isLists || isForms || isPlanner || isDatabase || isWorkspace; $('save-project').hidden = isTodo || isLists || isForms || isPlanner || isDatabase || isWorkspace; $('export-button').hidden = isTodo || isLists || isForms || isPlanner || isDatabase || isWorkspace;
    document.querySelector('.document-bar').hidden = isTodo || isLists || isForms || isPlanner || isDatabase || isWorkspace || isNotes; $('ribbon-tabs').hidden = isTodo || isLists || isForms || isPlanner || isDatabase || isWorkspace; $('toolbar').hidden = isTodo || isLists || isForms || isPlanner || isDatabase || isWorkspace;
    editor.hidden = !['pages'].includes(state.app); sheetWrap.hidden = state.app !== 'sheets'; slideWrap.hidden = state.app !== 'slides'; notesWrap.hidden = !['notes'].includes(state.app);
    editor.innerHTML = state.app === 'pages' ? safeHtml(doc.html) : '';
    if (state.app === 'pages') {
      applyPageLayout();
      applyPagesRibbonCollapsed();
      refreshPagesOutline();
      renderPagesFileDetails();
      renderPagesImportWarning();
    } else editor.removeAttribute('style');
    if (state.app === 'notes') renderNotesWorkspace();
    updateDocumentLanguage();
    if (state.app === 'sheets') { renderSheet(); applySheetZoom(); updateSheetFormulaBar(); }
    if (state.app === 'slides') renderSlides();
    if (isTodo) renderTodoWorkspace();
    else if (isLists) renderListsWorkspace();
    else if (isForms) window.BrightdeskFormsUI.render();
    else if (isPlanner) window.BrightdeskPlannerUI.render();
    else if (isDatabase) window.BrightdeskDatabaseUI.render();
    else if (isWorkspace) window.BrightdeskWorkspaceUI.render();
    else if (!['pages','sheets','slides','notes'].includes(state.app)) renderGenericWorkspace();
    renderToolbar();
    $('workspace').classList.toggle('focus-mode', state.focusMode);
  }
  syncAppNavigation();
  renderNotifications();
  document.querySelectorAll('.nav[data-app]').forEach(btn => {
    const visible = launchAppId ? btn.dataset.app !== launchAppId : installedApp(btn.dataset.app); btn.hidden = !visible; btn.classList.toggle('active', !suitePage && !languages && btn.dataset.app === state.app);
  });
  $('open-settings').hidden = Boolean(launchAppId);
  $('open-notifications').hidden = Boolean(launchAppId);
  if (launchAppId) $('notification-panel').hidden = true;
  $('manage-languages').classList.toggle('active', languages);
}
let notificationToastTimer = null;
function saveNotificationHistory() {
  try { localStorage.setItem('brightdesk-notifications-v1', JSON.stringify(state.notifications.slice(0, 30))); }
  catch (error) { console.warn('Notification history could not be saved locally.', error); }
}
function renderNotifications() {
  const list = $('notification-list');
  const button = $('open-notifications');
  const count = $('notification-count');
  if (!list || !button || !count) return;
  list.replaceChildren();
  const unread = state.notifications.filter(item => !item.read).length;
  count.textContent = unread > 9 ? '9+' : String(unread);
  count.hidden = unread === 0;
  button.setAttribute('aria-label', unread ? `Open notifications, ${unread} unread` : 'Open notifications');
  if (!state.notifications.length) {
    const empty = document.createElement('p'); empty.className = 'notification-empty'; empty.textContent = 'No notifications yet.'; list.append(empty); return;
  }
  state.notifications.forEach(item => {
    const card = document.createElement('article'); card.className = `notification-item${item.read ? '' : ' unread'}`;
    const heading = document.createElement('b'); heading.textContent = item.title;
    const message = document.createElement('p'); message.textContent = item.message;
    const time = document.createElement('small'); time.textContent = new Date(item.createdAt).toLocaleString();
    const content = document.createElement('div'); content.className = 'notification-item-copy'; content.append(heading, message, time); card.append(content);
    if (item.action === 'download-update' || item.action === 'install-update') {
      const action = document.createElement('button'); action.type = 'button'; action.className = 'secondary small-action notification-action';
      action.textContent = item.action === 'download-update' ? 'Download update' : 'Install update';
      action.addEventListener('click', () => runNotificationAction(item.id)); card.append(action);
    }
    list.append(card);
  });
}
function showNotificationToast(item) {
  const host = $('notification-toast');
  if (!host) return;
  host.replaceChildren();
  const card = document.createElement('div'); card.className = 'notification-toast-card';
  const copy = document.createElement('div'); copy.className = 'notification-toast-copy';
  const heading = document.createElement('b'); heading.textContent = item.title;
  const message = document.createElement('p'); message.textContent = item.message;
  copy.append(heading, message);
  const view = document.createElement('button'); view.type = 'button'; view.className = 'text-button'; view.textContent = 'View';
  view.addEventListener('click', () => { host.hidden = true; $('open-notifications').click(); });
  const dismiss = document.createElement('button'); dismiss.type = 'button'; dismiss.className = 'notification-toast-dismiss'; dismiss.setAttribute('aria-label', 'Dismiss notification'); dismiss.textContent = '×';
  dismiss.addEventListener('click', () => { host.hidden = true; });
  card.append(copy, view, dismiss); host.append(card); host.hidden = false;
  if (notificationToastTimer) clearTimeout(notificationToastTimer);
  notificationToastTimer = window.setTimeout(() => { host.hidden = true; }, 9000);
}
function addNotification({ title, message, status, action = null }) {
  const duplicate = state.notifications.find(item => item.status === status && item.message === message && Date.now() - new Date(item.createdAt).getTime() < 60000);
  if (duplicate) return duplicate;
  const item = { id: `notification-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, title, message, status, action, createdAt: new Date().toISOString(), read: false };
  state.notifications.unshift(item);
  state.notifications = state.notifications.slice(0, 30);
  saveNotificationHistory(); renderNotifications(); showNotificationToast(item);
  return item;
}
function markNotificationsRead() {
  state.notifications = state.notifications.map(item => ({ ...item, read: true }));
  saveNotificationHistory(); renderNotifications();
}
function clearNotifications() {
  state.notifications = [];
  saveNotificationHistory(); renderNotifications();
}
async function runNotificationAction(id) {
  const item = state.notifications.find(entry => entry.id === id);
  if (!item || !['download-update', 'install-update'].includes(item.action)) return;
  try {
    const result = item.action === 'download-update'
      ? await window.brightdesk.downloadUpdate()
      : await window.brightdesk.installUpdate();
    if (result?.ok === false) addNotification({ title: 'Update action needs attention', message: result.message || 'The update action could not be completed.', status: 'error' });
    else if (item.action === 'download-update') {
      item.action = null; item.message = 'The Brightdesk update is downloading.'; item.read = true;
      saveNotificationHistory(); renderNotifications();
    }
  } catch (error) {
    addNotification({ title: 'Update action failed', message: error.message || 'The update action could not be completed.', status: 'error' });
  }
}
function handleUpdateState(updateState) {
  if (!updateState) return;
  const message = $('update-message');
  if (message) { message.hidden = false; message.textContent = updateState.message || 'Update status is available.'; }
  if (updateState.status === 'available') {
    addNotification({ title: 'Brightdesk update available', message: updateState.message || 'A new Brightdesk update is available.', status: 'available', action: 'download-update' });
  } else if (updateState.status === 'downloaded') {
    addNotification({ title: 'Brightdesk update ready', message: updateState.message || 'The Brightdesk update is ready to install.', status: 'downloaded', action: 'install-update' });
  } else if (updateState.status === 'error') {
    addNotification({ title: 'Brightdesk update check failed', message: updateState.message || 'Brightdesk could not check for updates.', status: 'error' });
  }
}
function collectDocxBlocks() {
  const blocks=[];
  const walk=(el,type='paragraph')=>{
    if(el.nodeType===Node.TEXT_NODE){if(el.textContent.trim())blocks.push({type,text:el.textContent.trim()});return;}
    if(el.nodeType!==Node.ELEMENT_NODE)return;
    const tag=el.tagName.toLowerCase();const blockType=tag==='h1'?'h1':tag==='h2'?'h2':tag==='li'?'li':type;
    if(['p','div','h1','h2','h3','li','blockquote'].includes(tag)){
      const runs=[];const run=(node,style={})=>{if(node.nodeType===Node.TEXT_NODE){if(node.textContent)runs.push({text:node.textContent,...style});}else if(node.nodeType===Node.ELEMENT_NODE){const next={...style,bold:style.bold||['b','strong'].includes(node.tagName.toLowerCase()),italic:style.italic||['i','em'].includes(node.tagName.toLowerCase()),underline:style.underline||node.tagName.toLowerCase()==='u'};node.childNodes.forEach(n=>run(n,next));}};
      el.childNodes.forEach(n=>run(n));const text=runs.map(r=>r.text).join('').trim();if(text)blocks.push({type:blockType,text,bold:runs.length>0&&runs.every(r=>r.bold),italic:runs.length>0&&runs.every(r=>r.italic),underline:runs.length>0&&runs.every(r=>r.underline)});
    } else el.childNodes.forEach(n=>walk(n,type));
  };
  editor.childNodes.forEach(n=>walk(n));return blocks;
}
function exportPayload(){
  const doc=activeDoc(),title=$('doc-title').value||'Brightdesk file';doc.title=title;
  if(state.app==='pages')return {kind:'pages',title,html:editor.innerHTML,blocks:collectDocxBlocks()};
  if(state.app==='sheets')return {kind:'sheets',title,rows:doc.cells||[]};
  if(state.app==='slides')return {kind:'slides',title,slides:doc.slides||[]};
  if (state.app === 'notes') { const page = activeNotesPage(doc); return {kind:'notes',title:page.title || title,text:page.text || ''}; }
  return {kind:'notes',title,text:$('notes-editor').value||''};
}
async function exportCurrent(){try{const result=await window.brightdesk.exportFile(exportPayload());if(result?.canceled)return;setStatus('Exported successfully');}catch(error){alert(`Export failed: ${error.message}`);}}
async function exportPdf(){try{const result=await window.brightdesk.exportPdf({title:$('doc-title').value});if(!result?.canceled)setStatus('PDF exported');}catch(error){alert(`PDF export failed: ${error.message}`);}}
function importProject(data){
  if (launchAppId && data?.kind && data.kind !== launchAppId) throw new Error(`This Brightdesk ${appLabel(launchAppId)} installation opens ${appLabel(launchAppId)} files only.`);
  if(data?.docs && typeof data.docs === 'object'){
    state.docs={...clone(defaults),...data.docs};
    state.docs.notes = normalizeNotesDocument(state.docs.notes);
    for (const id of Object.keys(configs)) if (!state.docs[id] || typeof state.docs[id] !== 'object') state.docs[id] = clone(defaults[id]);
    const preferred = configs[state.app] ? state.app : 'pages';
    const target = state.setupComplete && installedApp(preferred) ? preferred : 'pages';
    if (!state.setupComplete || !installedApp(target)) { state.installedApps = [target]; state.setupComplete = true; }
    state.app = target; state.view = 'workspace'; state.ribbonTab = 'home'; state.focusMode = false;
    saveAppSetup(); return;
  }
  const kind=data?.kind;if(!configs[kind])throw new Error('This file could not be imported.');
  if (!installedApp(kind)) { state.installedApps.push(kind); state.setupComplete = true; saveAppSetup(); }
  if(kind==='pages')state.docs.pages={title:data.title||'Imported document',html:data.html?safeHtml(data.html):`<p>${escapeHtml(data.text||'')}</p>`};
  if(kind==='sheets')state.docs.sheets={title:data.title||'Imported spreadsheet',cells:(data.cells||[]).map(row=>row.map(v=>String(v??'')))};
  if(kind==='slides')state.docs.slides={title:data.title||'Imported presentation',slides:data.slides||clone(defaults.slides.slides),current:0};
  if(kind==='notes')state.docs.notes=normalizeNotesDocument({title:'My notes',text:data.text||'',notebooks:[{id:createNotesId('notes-notebook'),title:'Imported notes',pages:[{id:createNotesId('note-page'),parentId:null,title:data.title||'Imported note',text:data.text||''}]}]});
  state.app=kind; state.ribbonTab='home';
}
function escapeHtml(value){return String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));}
async function openFile(){try{const data=await window.brightdesk.openFile();if(!data)return;importProject(data);persist();render();setStatus('File opened');}catch(error){alert(`Could not open file: ${error.message}`);}}
async function saveProject(){try{const result=await window.brightdesk.saveProject({title:$('doc-title').value,docs:state.docs});if(!result?.canceled)setStatus('Project saved');}catch(error){alert(`Could not save project: ${error.message}`);}}
function applyPagesTheme() {
  state.theme = pagesTheme.normalizeTheme(state.theme);
  const dark = state.app === 'pages' && state.view === 'workspace' && state.theme === 'dark';
  document.documentElement.classList.toggle('pages-dark-mode', dark);
}

function togglePagesTheme() {
  state.theme = pagesTheme.normalizeTheme(state.theme) === 'dark' ? 'light' : 'dark';
  localStorage.setItem('brightdesk-pages-theme', state.theme);
  applyPagesTheme();
  renderToolbar();
  setStatus(state.theme === 'dark'
    ? 'Dark workspace enabled. Document pages remain light.'
    : 'Light workspace enabled.');
}

function normalisePagesImportWarnings(value) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  return value
    .filter(item => typeof item === 'string')
    .map(item => item.trim().slice(0, 1000))
    .filter(item => item && !seen.has(item) && seen.add(item))
    .slice(0, 20);
}

function renderPagesImportWarning() {
  const panel = $('pages-import-warning');
  const list = $('pages-import-warning-list');
  if (!panel || !list) return;
  const warnings = normalisePagesImportWarnings(state.docs.pages?.importWarnings);
  const visible = state.view === 'workspace' && state.app === 'pages' && warnings.length > 0;
  panel.hidden = !visible;
  list.replaceChildren();
  if (!visible) return;
  for (const warning of warnings) {
    const item = document.createElement('li');
    item.textContent = warning;
    list.append(item);
  }
}

function selectPagesRibbonTab(tabKey, focus = false) {
  const availableTabs = ribbonTabs[state.app] || ['home'];
  if (!availableTabs.includes(tabKey)) return;
  state.ribbonTab = tabKey;
  renderToolbar();
  if (focus) document.querySelector(`#ribbon-tabs [data-ribbon-tab="${tabKey}"]`)?.focus();
}

function applyPagesRibbonCollapsed() {
  const workspace = $('workspace');
  const toolbar = $('toolbar');
  const toggle = $('pages-ribbon-toggle');
  if (!workspace || !toolbar || !toggle) return;
  const presentation = pagesRibbonControls.getPresentationState(state.app, state.ribbonCollapsed);
  workspace.classList.toggle('pages-ribbon-collapsed', presentation.collapsed);
  if (state.app === 'pages') toolbar.hidden = presentation.toolbarHidden;
  toggle.setAttribute('aria-expanded', String(presentation.expanded));
  toggle.textContent = presentation.expanded ? 'Collapse ribbon' : 'Expand ribbon';
  toggle.title = toggle.textContent;
}

function togglePagesRibbon() {
  state.ribbonCollapsed = !state.ribbonCollapsed;
  try {
    localStorage.setItem('brightdesk-pages-ribbon-collapsed', String(state.ribbonCollapsed));
  } catch (error) {
    console.warn('The ribbon display preference could not be saved.', error);
  }
  applyPagesRibbonCollapsed();
}

function executePagesQuickCommand(command) {
  return pagesRibbonControls.executeQuickCommand(command, {
    appId: state.app,
    getDocument: activeDoc,
    title: $('doc-title').value,
    serializeDocument: serializePagesDocument,
    persist,
    focusEditor: () => editor.focus(),
    execCommand: name => document.execCommand(name),
    refreshOutline: refreshPagesOutline,
    schedulePagination: schedulePagesPagination
  });
}

function refreshPagesOutline() {
  const list = $('pages-outline');
  if (!list) return;
  const query = ($('pages-outline-search')?.value || '').trim().toLocaleLowerCase();
  const headings = [...editor.querySelectorAll('h1,h2,h3')].filter(heading => heading.textContent.trim());
  const visible = headings.filter(heading => !query || heading.textContent.toLocaleLowerCase().includes(query));
  list.replaceChildren();
  if (!headings.length) {
    const empty = document.createElement('p');
    empty.className = 'pages-outline-empty';
    empty.textContent = 'Add headings to build your document outline.';
    list.append(empty);
    return;
  }
  if (!visible.length) {
    const empty = document.createElement('p');
    empty.className = 'pages-outline-empty';
    empty.textContent = 'No matching headings.';
    list.append(empty);
    return;
  }
  visible.forEach(heading => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'pages-outline-item';
    button.dataset.level = heading.tagName.toLowerCase();
    button.textContent = heading.textContent.trim();
    button.title = heading.textContent.trim();
    button.addEventListener('click', () => {
      heading.scrollIntoView({ block: 'center', behavior: 'auto' });
      editor.focus();
    });
    list.append(button);
  });
}

let pagesFindMatchIndex = -1;

function getPagesSearchSegments() {
  const blockTags = new Set(['ADDRESS','ARTICLE','BLOCKQUOTE','DIV','H1','H2','H3','LI','P','PRE','SECTION','TD','TH']);
  const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
  const segments = [];
  let node;
  while ((node = walker.nextNode())) {
    if (!node.nodeValue || !node.nodeValue.length) continue;
    let block = node.parentElement;
    while (block && block !== editor && !blockTags.has(block.tagName)) block = block.parentElement;
    segments.push({ text: node.nodeValue, blockId: block || editor, node });
  }
  return segments;
}

function findPagesMatches() {
  const query = $('pages-find-query').value;
  return window.BrightdeskTextSearch.findTextMatches(getPagesSearchSegments(), query, {
    caseSensitive: $('pages-find-case').checked,
    wholeWord: $('pages-find-whole-word').checked
  });
}

function updatePagesFindStatus(matches, selectedIndex = -1) {
  const status = $('pages-find-status');
  if (!status) return;
  const query = $('pages-find-query').value;
  if (!query) {
    status.textContent = 'Enter text to find.';
    return;
  }
  if (!matches.length) {
    status.textContent = 'No matches found.';
    return;
  }
  const countText = matches.length === 1 ? '1 match' : `${matches.length} matches`;
  status.textContent = selectedIndex >= 0
    ? `${countText} · Match ${selectedIndex + 1} of ${matches.length}`
    : countText;
}

function selectPagesSearchMatch(match) {
  if (!match?.parts?.length) return false;
  const first = match.parts[0];
  const last = match.parts[match.parts.length - 1];
  if (!first.node?.isConnected || !last.node?.isConnected) return false;
  const range = document.createRange();
  range.setStart(first.node, first.start);
  range.setEnd(last.node, last.end);
  editor.focus();
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
  first.node.parentElement?.scrollIntoView({ block: 'nearest', behavior: 'auto' });
  return true;
}

function refreshPagesFindStatus() {
  pagesFindMatchIndex = -1;
  const matches = findPagesMatches();
  updatePagesFindStatus(matches);
}

function findNextPagesMatch() {
  const matches = findPagesMatches();
  if (!matches.length) {
    pagesFindMatchIndex = -1;
    updatePagesFindStatus(matches);
    return;
  }
  pagesFindMatchIndex = (pagesFindMatchIndex + 1) % matches.length;
  if (!selectPagesSearchMatch(matches[pagesFindMatchIndex])) {
    pagesFindMatchIndex = -1;
    updatePagesFindStatus([]);
    return;
  }
  updatePagesFindStatus(matches, pagesFindMatchIndex);
}

function replacePagesMatch(match, replacement) {
  if (!match?.parts?.length) return false;
  const first = match.parts[0];
  const last = match.parts[match.parts.length - 1];
  if (!first.node?.isConnected || !last.node?.isConnected) return false;
  const range = document.createRange();
  range.setStart(first.node, first.start);
  range.setEnd(last.node, last.end);
  range.deleteContents();
  const inserted = document.createTextNode(replacement);
  range.insertNode(inserted);
  const caret = document.createRange();
  caret.setStartAfter(inserted);
  caret.collapse(true);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(caret);
  return true;
}

function commitPagesSearchReplacement() {
  state.docs.pages.html = serializePagesDocument();
  persist();
  schedulePagesPagination();
  refreshPagesOutline();
  pagesFindMatchIndex = -1;
  refreshPagesFindStatus();
}

function replaceCurrentPagesMatch() {
  const matches = findPagesMatches();
  if (!matches.length) {
    pagesFindMatchIndex = -1;
    updatePagesFindStatus(matches);
    return;
  }
  const index = pagesFindMatchIndex >= 0 && pagesFindMatchIndex < matches.length ? pagesFindMatchIndex : 0;
  const replacement = $('pages-replace-query').value;
  if (!replacePagesMatch(matches[index], replacement)) {
    refreshPagesFindStatus();
    return;
  }
  commitPagesSearchReplacement();
}

function replaceAllPagesMatches() {
  const matches = findPagesMatches();
  if (!matches.length) {
    pagesFindMatchIndex = -1;
    updatePagesFindStatus(matches);
    return;
  }
  const replacement = $('pages-replace-query').value;
  let replaced = 0;
  for (const match of [...matches].reverse()) {
    if (replacePagesMatch(match, replacement)) replaced++;
  }
  commitPagesSearchReplacement();
  $('pages-find-status').textContent = replaced === 1
    ? 'Replaced 1 occurrence.'
    : `Replaced ${replaced} occurrences.`;
}

function openPagesFindPanel(focusReplace = false) {
  const panel = $('pages-find-panel');
  panel.hidden = false;
  $('pages-find-toggle').setAttribute('aria-expanded', 'true');
  (focusReplace ? $('pages-replace-query') : $('pages-find-query')).focus();
}

function applyPagesParagraphStyle(styleKey) {
  const styles = {
    normal: { tag: 'P' },
    noSpacing: { tag: 'P', className: 'pages-doc-no-spacing' },
    title: { tag: 'P', className: 'pages-doc-title' },
    subtitle: { tag: 'P', className: 'pages-doc-subtitle' },
    heading1: { tag: 'H1' },
    heading2: { tag: 'H2' },
    heading3: { tag: 'H3' }
  };
  const style = styles[styleKey];
  if (!style) return;
  editor.focus();
  document.execCommand('formatBlock', false, style.tag);
  const selection = window.getSelection();
  let block = selection?.anchorNode;
  if (block?.nodeType === Node.TEXT_NODE) block = block.parentElement;
  while (block && block !== editor && !['P','H1','H2','H3','DIV'].includes(block.tagName)) block = block.parentElement;
  if (block && block !== editor) {
    block.classList.remove('pages-doc-title', 'pages-doc-no-spacing', 'pages-doc-subtitle');
    if (style.className) block.classList.add(style.className);
  }
  persist();
  refreshPagesOutline();
  schedulePagesPagination();
}

function addPagesStylesGallery(toolbar) {
  const group = document.createElement('div');
  group.className = 'ribbon-group pages-style-gallery';
  const choices = [
    { label: 'Normal', styleKey: 'normal', style: 'normal', sample: 'AaBbCcDd' },
    { label: 'No Spacing', styleKey: 'noSpacing', style: 'no-spacing', sample: 'AaBbCcDd' },
    { label: 'Heading 1', styleKey: 'heading1', style: 'heading-one', sample: 'Heading 1' },
    { label: 'Title', styleKey: 'title', style: 'title', sample: 'Document title' },
    { label: 'Heading 2', styleKey: 'heading2', style: 'heading-two', sample: 'Heading 2' },
    { label: 'Subtitle', styleKey: 'subtitle', style: 'subtitle', sample: 'Document subtitle' }
  ];
  const commands = document.createElement('div');
  commands.className = 'ribbon-command-row pages-style-options';
  choices.forEach(choice => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'pages-style-preview';
    button.dataset.style = choice.style;
    button.setAttribute('aria-label', `Apply ${choice.label} paragraph style`);
    button.title = `Apply ${choice.label} paragraph style`;
    const sample = document.createElement('span');
    sample.className = `pages-style-sample ${choice.style}`;
    sample.textContent = choice.sample;
    const label = document.createElement('span');
    label.className = 'pages-style-label';
    label.textContent = choice.label;
    button.append(sample, label);
    button.addEventListener('click', () => applyPagesParagraphStyle(choice.styleKey));
    commands.append(button);
  });
  const caption = document.createElement('span');
  caption.className = 'ribbon-group-label';
  caption.textContent = 'Styles';
  group.append(commands, caption);
  toolbar.append(group);
}

function applyPagesDocumentDesign() {
  if (state.app !== 'pages' || !pagesStyleSets) return;
  editor.dataset.styleSet = pagesStyleSets.normalizeStyleSet(activeDoc().styleSet);
  editor.dataset.watermark = pagesStyleSets.normalizeWatermark(activeDoc().watermark);
  editor.dataset.pageColor = pagesStyleSets.normalizePageColor(activeDoc().pageColor);
  editor.dataset.pageBorder = pagesStyleSets.normalizePageBorder(activeDoc().pageBorder);
}

function setPagesStyleSet(styleSetId) {
  if (state.app !== 'pages') return;
  activeDoc().styleSet = pagesStyleSets.normalizeStyleSet(styleSetId);
  applyPagesDocumentDesign();
  paginatePagesDocument();
  activeDoc().html = serializePagesDocument();
  persist();
  renderToolbar();
}

function setPagesWatermark(watermark) {
  if (state.app !== 'pages') return;
  activeDoc().watermark = pagesStyleSets.normalizeWatermark(watermark);
  applyPagesDocumentDesign();
  paginatePagesDocument();
  activeDoc().html = serializePagesDocument();
  persist();
  renderToolbar();
}

function stopPagesReadAloud(updateStatus = true) {
  pagesReadAloudRunId++;
  window.speechSynthesis?.cancel();
  pagesReadAloudQueue = [];
  pagesReadAloudIndex = 0;
  pagesReadAloudVoice = null;
  if (updateStatus) setStatus('Read Aloud stopped.');
}

function speakNextPagesReadAloud(runId) {
  if (runId !== pagesReadAloudRunId || state.app !== 'pages') return;
  if (pagesReadAloudIndex >= pagesReadAloudQueue.length) {
    pagesReadAloudQueue = [];
    pagesReadAloudVoice = null;
    setStatus('Finished reading the document.');
    return;
  }

  const utterance = new window.SpeechSynthesisUtterance(pagesReadAloudQueue[pagesReadAloudIndex]);
  utterance.voice = pagesReadAloudVoice;
  utterance.lang = pagesReadAloudVoice.lang || state.proofingLanguage || 'en-AU';
  utterance.onend = () => {
    if (runId !== pagesReadAloudRunId) return;
    pagesReadAloudIndex++;
    speakNextPagesReadAloud(runId);
  };
  utterance.onerror = () => {
    if (runId !== pagesReadAloudRunId) return;
    stopPagesReadAloud(false);
    setStatus('Read Aloud stopped because the local voice could not continue.');
  };
  window.speechSynthesis.speak(utterance);
}

function startPagesReadAloud() {
  if (state.app !== 'pages') return;
  const speech = window.speechSynthesis;
  if (!speech || typeof window.SpeechSynthesisUtterance !== 'function') {
    setStatus('Read Aloud is not available on this computer.');
    return;
  }

  const voice = pagesReadAloud.selectLocalVoice(speech.getVoices(), state.proofingLanguage);
  if (!voice) {
    setStatus('No local speech voice is available. Add a voice in your system settings and try again.');
    return;
  }

  const chunks = pagesReadAloud.splitTextIntoChunks(editor.innerText || '');
  if (!chunks.length) {
    setStatus('There is no document text to read yet.');
    return;
  }

  stopPagesReadAloud(false);
  pagesReadAloudQueue = chunks;
  pagesReadAloudIndex = 0;
  pagesReadAloudVoice = voice;
  const runId = ++pagesReadAloudRunId;
  setStatus(`Reading aloud with ${voice.name} (local voice).`);
  speakNextPagesReadAloud(runId);
}

function togglePagesReadAloud() {
  const speech = window.speechSynthesis;
  if (!speech) {
    startPagesReadAloud();
    return;
  }
  if (speech.speaking && !speech.paused) {
    speech.pause();
    setStatus('Read Aloud paused.');
  } else if (speech.paused) {
    speech.resume();
    setStatus('Read Aloud resumed.');
  } else {
    startPagesReadAloud();
  }
}

function createPagesHeadingId() {
  const bytes = new Uint8Array(12);
  window.crypto.getRandomValues(bytes);
  return `pages-heading-${[...bytes].map(value => value.toString(16).padStart(2, '0')).join('')}`;
}

function collectPagesTocEntries() {
  const headings = [...editor.querySelectorAll('h1,h2,h3')]
    .filter(heading => !heading.closest('.pages-toc'));
  const usedIds = new Set();

  const rows = headings.map(heading => {
    let id = pagesReferences.normalizeHeadingId(heading.id);
    if (!id || usedIds.has(id)) {
      do { id = createPagesHeadingId(); } while (usedIds.has(id));
      heading.id = id;
    }
    usedIds.add(id);
    return { id, level: Number(heading.tagName.slice(1)), text: heading.textContent };
  });

  return pagesReferences.buildTocEntries(rows);
}

function insertOrUpdatePagesTableOfContents() {
  const entries = collectPagesTocEntries();
  if (!entries.length) {
    setStatus('Add a Heading 1, Heading 2 or Heading 3 before inserting a table of contents.');
    return;
  }

  const toc = document.createElement('div');
  toc.className = 'pages-toc';
  const title = document.createElement('p');
  title.className = 'pages-toc-title';
  title.textContent = 'Contents';
  const list = document.createElement('ol');

  entries.forEach(entry => {
    const item = document.createElement('li');
    if (entry.level > 1) item.className = `pages-toc-level-${entry.level}`;
    const link = document.createElement('a');
    link.href = `#${entry.id}`;
    link.textContent = entry.text;
    item.append(link);
    list.append(item);
  });

  toc.append(title, list);
  const existing = editor.querySelector('.pages-toc');
  if (existing) existing.replaceWith(toc);
  else editor.insertBefore(toc, editor.firstChild);

  activeDoc().html = serializePagesDocument();
  persist();
  schedulePagesPagination();
  setStatus(`Table of contents updated with ${entries.length} heading(s).`);
}

function setPagesPageColor(pageColor) {
  if (state.app !== 'pages') return;
  activeDoc().pageColor = pagesStyleSets.normalizePageColor(pageColor);
  applyPagesDocumentDesign();
  persist();
}

function setPagesPageBorder(pageBorder) {
  if (state.app !== 'pages') return;
  activeDoc().pageBorder = pagesStyleSets.normalizePageBorder(pageBorder);
  applyPagesDocumentDesign();
  persist();
}

function addPagesDesignGallery(toolbar) {
  const group = document.createElement('div');
  group.className = 'ribbon-group pages-design-gallery';
  const commands = document.createElement('div');
  commands.className = 'ribbon-command-row pages-design-options';
  const selected = pagesStyleSets.normalizeStyleSet(activeDoc().styleSet);

  Object.values(pagesStyleSets.STYLE_SETS).forEach(styleSet => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'pages-design-card';
    button.dataset.styleSet = styleSet.id;
    button.setAttribute('aria-pressed', String(selected === styleSet.id));
    button.setAttribute('aria-label', `Apply ${styleSet.name} document style`);
    button.title = styleSet.description;

    const preview = document.createElement('span');
    preview.className = 'pages-design-swatch';
    const heading = document.createElement('span');
    heading.className = 'pages-design-swatch-title';
    heading.textContent = 'Aa';
    const body = document.createElement('span');
    body.className = 'pages-design-swatch-lines';
    body.textContent = 'Document heading';
    preview.append(heading, body);

    const label = document.createElement('span');
    label.className = 'pages-design-card-label';
    label.textContent = styleSet.name;
    button.append(preview, label);
    button.addEventListener('click', () => setPagesStyleSet(styleSet.id));
    commands.append(button);
  });

  const caption = document.createElement('span');
  caption.className = 'ribbon-group-label';
  caption.textContent = 'Style set';
  group.append(commands, caption);
  toolbar.append(group);
}

function addPagesWatermarkControl(toolbar) {
  const commands = ribbonGroup(toolbar, 'Page background');
  const settings = document.createElement('div');
  settings.className = 'pages-design-settings';
  const addSelect = (labelText, ariaLabel, options, currentValue, onChange) => {
    const label = document.createElement('label');
    label.className = 'pages-watermark-setting';
    label.textContent = labelText;
    const select = document.createElement('select');
    select.className = 'pages-watermark-select';
    select.setAttribute('aria-label', ariaLabel);
    options.forEach(([value, text]) => {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = text;
      select.append(option);
    });
    select.value = currentValue;
    select.addEventListener('change', () => onChange(select.value));
    label.append(select);
    settings.append(label);
  };
  addSelect('Watermark', 'Document watermark', [
    ['none', 'None'], ['draft', 'Draft'], ['confidential', 'Confidential']
  ], pagesStyleSets.normalizeWatermark(activeDoc().watermark), setPagesWatermark);
  addSelect('Page colour', 'Page colour', [
    ['white', 'White'], ['warm', 'Warm'], ['mist', 'Mist']
  ], pagesStyleSets.normalizePageColor(activeDoc().pageColor), setPagesPageColor);
  addSelect('Page border', 'Page border', [
    ['subtle', 'Fine line'], ['none', 'None'], ['double', 'Double line']
  ], pagesStyleSets.normalizePageBorder(activeDoc().pageBorder), setPagesPageBorder);
  commands.append(settings);
}

let pagesSavedEditorRange = null;

function rememberPagesEditorSelection(clearIfInvalid = false) {
  const selection = window.getSelection();
  if (!selection?.rangeCount || !selection.anchorNode || !selection.focusNode) {
    if (clearIfInvalid) pagesSavedEditorRange = null;
    return false;
  }
  if (!editor.contains(selection.anchorNode) || !editor.contains(selection.focusNode)) {
    if (clearIfInvalid) pagesSavedEditorRange = null;
    return false;
  }
  pagesSavedEditorRange = selection.getRangeAt(0).cloneRange();
  return true;
}

function restorePagesEditorSelection() {
  const range = pagesSavedEditorRange;
  if (!range || !range.startContainer?.isConnected || !range.endContainer?.isConnected
    || !editor.contains(range.startContainer) || !editor.contains(range.endContainer)) return false;
  const selection = window.getSelection();
  if (!selection) return false;
  selection.removeAllRanges();
  selection.addRange(range);
  return true;
}

function finishPagesFormattingChange() {
  activeDoc().html = serializePagesDocument();
  persist();
  refreshPagesOutline();
  schedulePagesPagination();
}

function applyPagesInlineFormat(property, value) {
  if (property === 'font-family' && !Object.hasOwn(SAFE_PAGES_FONT_FAMILIES, value)) return false;
  if (property === 'font-size' && !SAFE_PAGES_FONT_SIZES.has(value)) return false;
  if (!['font-family', 'font-size'].includes(property)) return false;
  const styleValue = property === 'font-family' ? SAFE_PAGES_FONT_FAMILIES[value] : value;

  editor.focus();
  if (!restorePagesEditorSelection()) {
    setStatus('Select some document text first, then choose the formatting.');
    return false;
  }

  const selection = window.getSelection();
  const range = selection?.rangeCount ? selection.getRangeAt(0) : null;
  if (!range || range.collapsed || !editor.contains(range.commonAncestorContainer)) {
    setStatus('Select some document text first, then choose the formatting.');
    return false;
  }

  const textNodes = [];
  const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    if (node.nodeValue && range.intersectsNode(node)) textNodes.push(node);
  }
  if (!textNodes.length) return false;

  const wrappers = [];
  for (const textNode of textNodes.reverse()) {
    const start = range.startContainer === textNode ? range.startOffset : 0;
    const end = range.endContainer === textNode ? range.endOffset : textNode.length;
    if (end <= start) continue;
    const segment = document.createRange();
    segment.setStart(textNode, start);
    segment.setEnd(textNode, end);
    const span = document.createElement('span');
    span.style.setProperty(property, styleValue);
    segment.surroundContents(span);
    wrappers.push(span);
  }

  if (!wrappers.length) return false;
  wrappers.reverse();
  const formattedRange = document.createRange();
  formattedRange.setStartBefore(wrappers[0]);
  formattedRange.setEndAfter(wrappers[wrappers.length - 1]);
  selection.removeAllRanges();
  selection.addRange(formattedRange);
  pagesSavedEditorRange = formattedRange.cloneRange();
  finishPagesFormattingChange();
  setStatus(property === 'font-family' ? 'Font family applied.' : 'Font size applied.');
  return true;
}

function addPagesFontControls(container) {
  const group = document.createElement('div');
  group.className = 'pages-font-controls ribbon-group';
  const controls = document.createElement('div');
  controls.className = 'pages-font-control-row';

  const addChoice = (id, label, choices, property, className) => {
    const select = document.createElement('select');
    select.id = id;
    select.className = 'pages-format-select ' + className;
    select.setAttribute('aria-label', label);
    select.title = label;
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = label;
    select.append(placeholder);
    choices.forEach(([value, caption]) => {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = caption;
      select.append(option);
    });
    select.addEventListener('pointerdown', () => rememberPagesEditorSelection(true));
    select.addEventListener('focus', () => rememberPagesEditorSelection());
    select.addEventListener('change', () => {
      const value = select.value;
      if (value) applyPagesInlineFormat(property, value);
      select.value = '';
    });
    controls.append(select);
  };

  addChoice('pages-font-family', 'Font family', Object.entries(SAFE_PAGES_FONT_FAMILIES), 'font-family', 'pages-font-family-select');
  addChoice('pages-font-size', 'Font size', [...SAFE_PAGES_FONT_SIZES].map(size => [size, size.replace('pt', '')]), 'font-size', 'pages-font-size-select');

  const caption = document.createElement('span');
  caption.className = 'ribbon-group-label';
  caption.textContent = 'Font';
  group.append(controls, caption);
  container.append(group);
}

function updatePagesRuler() {
  const wrap = $('pages-ruler-wrap');
  if (!wrap || !pageLayout) return;
  const visible = state.app === 'pages' && state.showRuler;
  wrap.hidden = !visible;
  if (!visible) return;

  const settings = pageLayout.normalizePageLayout(activeDoc().pageSettings || {});
  const dimensions = pageLayout.getPageDimensions(settings);
  const margin = pageLayout.PAGE_MARGINS[settings.margin];
  const ruler = $('pages-ruler');
  ruler.style.width = `${dimensions.width}px`;
  ruler.style.maxWidth = 'calc(100% - 40px)';
  $('pages-ruler-left-margin').style.width = `${margin / dimensions.width * 100}%`;
  $('pages-ruler-right-margin').style.width = `${margin / dimensions.width * 100}%`;

  const ticks = $('pages-ruler-ticks');
  ticks.replaceChildren();
  for (const mark of pageLayout.getRulerMarks(settings, 'cm')) {
    const tick = document.createElement('span');
    tick.className = mark.major ? 'pages-ruler-tick is-major' : 'pages-ruler-tick';
    tick.style.left = `${mark.position / dimensions.width * 100}%`;
    tick.setAttribute('aria-label', `${mark.value} centimetres`);
    if (mark.label) {
      const label = document.createElement('span');
      label.className = 'pages-ruler-label';
      label.textContent = mark.label;
      tick.append(label);
    }
    ticks.append(tick);
  }
  ruler.setAttribute('aria-label', `Horizontal ruler in centimetres for ${settings.size} ${settings.orientation}`);
}

let pagesPaginationTimer = null;

function serializePagesDocument() {
  const output = document.createElement('div');
  for (const node of [...editor.childNodes]) {
    if (node.nodeType === Node.ELEMENT_NODE && node.classList.contains('pages-document-page')) {
      for (const child of [...node.childNodes]) output.append(child.cloneNode(true));
    } else {
      output.append(node.cloneNode(true));
    }
  }
  return output.innerHTML;
}

function getPagesSourceNodes() {
  const source = [];
  for (const child of [...editor.childNodes]) {
    if (child.nodeType === Node.ELEMENT_NODE && child.classList.contains('pages-document-page')) {
      source.push(...child.childNodes);
    } else {
      source.push(child);
    }
  }

  const nodes = [];
  for (const node of source) {
    if (node.nodeType === Node.TEXT_NODE) {
      if (!node.nodeValue.trim()) continue;
      const paragraph = document.createElement('p');
      paragraph.textContent = node.nodeValue;
      node.parentNode?.replaceChild(paragraph, node);
      nodes.push(paragraph);
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      nodes.push(node);
    }
  }

  // Keep explicit breaks between top-level blocks, not inside editable paragraphs.
  for (let index = 0; index < nodes.length; index++) {
    const block = nodes[index];
    if (block.tagName === 'HR' || typeof block.querySelectorAll !== 'function') continue;
    const nestedBreaks = [...block.querySelectorAll('hr[data-pages-page-break="true"]')];
    for (const marker of nestedBreaks) {
      marker.remove();
      nodes.splice(index + 1, 0, marker);
      index++;
    }
  }
  return nodes;
}

function measurePagesDocumentBlocks(items, settings) {
  const dimensions = pageLayout.getPageDimensions(settings);
  const margin = pageLayout.PAGE_MARGINS[settings.margin];
  const contentWidth = Math.max(80, dimensions.width - margin * 2);
  const measurer = document.createElement('div');
  measurer.className = 'editor pages-page-measurer';
  const editorStyle = getComputedStyle(editor);
  Object.assign(measurer.style, {
    position: 'fixed',
    left: '-100000px',
    top: '0',
    width: `${contentWidth}px`,
    minWidth: `${contentWidth}px`,
    maxWidth: `${contentWidth}px`,
    minHeight: '0',
    height: 'auto',
    padding: '0',
    margin: '0',
    overflow: 'visible',
    display: 'block',
    flex: 'none',
    visibility: 'hidden',
    pointerEvents: 'none',
    fontFamily: editorStyle.fontFamily,
    fontSize: editorStyle.fontSize,
    lineHeight: editorStyle.lineHeight
  });
  document.body.append(measurer);
  try {
    return items.map(item => {
      measurer.replaceChildren(item.node.cloneNode(true));
      const measured = measurer.firstElementChild;
      if (!measured) return { ...item, height: 0 };
      const rect = measured.getBoundingClientRect();
      const style = getComputedStyle(measured);
      const marginTop = Number.parseFloat(style.marginTop) || 0;
      const marginBottom = Number.parseFloat(style.marginBottom) || 0;
      return { ...item, height: rect.height + marginTop + marginBottom };
    });
  } finally {
    measurer.remove();
  }
}

function paginatePagesDocument() {
  if (state.app !== 'pages' || !pageLayout || !pagePagination) return 0;
  const selection = window.getSelection();
  const savedRange = selection?.rangeCount && editor.contains(selection.anchorNode)
    ? selection.getRangeAt(0).cloneRange()
    : null;
  const existingPages = [...editor.children].filter(node => node.classList.contains('pages-document-page'));
  const sourceNodes = getPagesSourceNodes();
  const flowItems = [];
  let pendingBreaks = [];
  let orphanBreaks = [];

  for (const node of sourceNodes) {
    if (node.nodeType === Node.ELEMENT_NODE && node.matches('hr[data-pages-page-break="true"]')) {
      pendingBreaks.push(node);
      continue;
    }
    flowItems.push({
      node,
      height: 0,
      pageBreakBefore: pendingBreaks.length > 0,
      leadingBreaks: pendingBreaks,
      trailingBreaks: []
    });
    pendingBreaks = [];
  }
  if (pendingBreaks.length) {
    if (flowItems.length) flowItems[flowItems.length - 1].trailingBreaks.push(...pendingBreaks);
    else orphanBreaks = pendingBreaks;
  }

  const settings = pageLayout.normalizePageLayout(activeDoc().pageSettings || {});
  const dimensions = pageLayout.getPageDimensions(settings);
  const margin = pageLayout.PAGE_MARGINS[settings.margin];
  const availableHeight = Math.max(80, dimensions.height - margin * 2);
  const measured = measurePagesDocumentBlocks(flowItems, settings);
  const groups = pagePagination.paginateBlocks(measured, availableHeight);
  const pageGroups = groups.length ? groups : [[]];

  editor.style.width = '100%';
  editor.style.maxWidth = 'none';
  editor.style.minHeight = '0';
  editor.style.height = 'auto';
  editor.style.padding = '0';
  editor.style.margin = '0';
  editor.style.background = 'transparent';
  editor.style.border = '0';
  editor.style.boxShadow = 'none';
  editor.style.display = 'flex';
  editor.style.flexDirection = 'column';
  editor.style.alignItems = 'center';
  editor.style.gap = '24px';
  editor.style.overflow = 'visible';

  pageGroups.forEach((indices, pageIndex) => {
    const page = document.createElement('div');
    page.className = 'pages-document-page';
    page.setAttribute('role', 'group');
    page.setAttribute('aria-label', `Page ${pageIndex + 1}`);
    page.dataset.pageNumber = String(pageIndex + 1);
    const watermark = pagesStyleSets.normalizeWatermark(activeDoc().watermark);
    if (watermark !== 'none') page.dataset.watermark = watermark;
    page.setAttribute('data-placeholder', editor.getAttribute('data-placeholder') || 'Start writing…');
    const pageStyle = pageLayout.getPageStyle(settings);
    Object.assign(page.style, pageStyle, {
      background: pagesStyleSets.getPageColor(activeDoc().pageColor),
      border: pagesStyleSets.getPageBorder(activeDoc().pageBorder),
      height: `${dimensions.height}px`,
      minHeight: `${dimensions.height}px`,
      margin: '0 auto',
      flex: '0 0 auto',
      overflow: 'visible',
      position: 'relative'
    });
    editor.append(page);

    for (const itemIndex of indices) {
      const item = measured[itemIndex];
      if (!item) continue;
      item.leadingBreaks.forEach(marker => page.append(marker));
      if (item.node) page.append(item.node);
      item.trailingBreaks.forEach(marker => page.append(marker));
    }
    if (pageIndex === 0) orphanBreaks.forEach(marker => page.append(marker));
    if (page.scrollHeight > page.clientHeight + 1) {
      page.classList.add('is-overflowing');
      page.style.height = `${page.scrollHeight}px`;
      page.style.minHeight = `${page.scrollHeight}px`;
    }
  });

  existingPages.forEach(page => page.remove());
  if (savedRange && savedRange.startContainer.isConnected && savedRange.endContainer.isConnected) {
    try {
      selection.removeAllRanges();
      selection.addRange(savedRange);
    } catch {}
  }
  return pageGroups.length;
}

function schedulePagesPagination() {
  if (state.app !== 'pages') return;
  if (pagesPaginationTimer) clearTimeout(pagesPaginationTimer);
  pagesPaginationTimer = setTimeout(() => {
    pagesPaginationTimer = null;
    if (state.app !== 'pages') return;
    paginatePagesDocument();
    activeDoc().html = serializePagesDocument();
    persist();
    refreshPagesOutline();
    if (!$('pages-find-panel').hidden) refreshPagesFindStatus();
  }, 180);
}

function insertPagesPageBreak() {
  editor.focus();
  let selection = window.getSelection();
  let range = selection?.rangeCount ? selection.getRangeAt(0) : null;
  if (!range || !editor.contains(range.commonAncestorContainer)) {
    range = document.createRange();
    const lastPage = editor.querySelector('.pages-document-page:last-child');
    if (lastPage?.lastChild) range.selectNodeContents(lastPage.lastChild);
    else range.selectNodeContents(editor);
    range.collapse(false);
    selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  }
  range.deleteContents();
  const marker = document.createElement('hr');
  marker.setAttribute('data-pages-page-break', 'true');
  range.insertNode(marker);
  const page = marker.closest('.pages-document-page');
  let topBlock = marker;
  while (topBlock.parentElement && topBlock.parentElement !== page) topBlock = topBlock.parentElement;
  if (page && topBlock !== marker && topBlock.parentElement === page) topBlock.after(marker);
  const caret = document.createRange();
  caret.setStartAfter(marker);
  caret.collapse(true);
  selection.removeAllRanges();
  selection.addRange(caret);
  activeDoc().html = serializePagesDocument();
  persist();
  schedulePagesPagination();
}

function renderPagesFileDetails() {
  const doc = state.docs.pages || defaults.pages;
  $('pages-file-title').textContent = String(doc.title || defaults.pages.title);
  $('pages-file-word-count').textContent = String((editor.innerText.trim().match(/\S+/g) || []).length);
  const pageCount = editor.querySelectorAll('.pages-document-page').length;
  $('pages-file-page-count').textContent = pageCount ? String(pageCount) : 'Not available';
}

function openPagesBackstage() {
  if (state.app !== 'pages') return;
  const active = document.activeElement;
  pagesFileReturnFocus = active && active !== $('pages-file-back') && !active.closest?.('#pages-file-backstage') ? active : $('pages-file-button');
  activeDoc().html = serializePagesDocument();
  activeDoc().title = $('doc-title').value;
  persist();
  state.fileBackstageOpen = true;
  renderPagesFileDetails();
  $('pages-file-backstage').hidden = false;
  $('workspace').classList.add('pages-file-open');
  $('pages-file-back').focus();
}

function closePagesBackstage() {
  state.fileBackstageOpen = false;
  $('pages-file-backstage').hidden = true;
  $('workspace').classList.remove('pages-file-open');
  const target = pagesFileReturnFocus;
  pagesFileReturnFocus = null;
  if (target?.isConnected && !target.closest('[hidden]')) target.focus();
  else $('pages-file-button').focus();
}

async function executePagesFileAction(action) {
  switch (action) {
    case 'new':
      state.docs.pages = clone(defaults.pages);
      state.fileBackstageOpen = false;
      state.ribbonTab = 'home';
      persist(); render(); editor.focus(); setStatus('New blank document created'); return true;
    case 'open': closePagesBackstage(); return await openFile();
    case 'save': { const saved = executePagesQuickCommand('save'); closePagesBackstage(); return saved; }
    case 'save-project': closePagesBackstage(); return await saveProject();
    case 'export': closePagesBackstage(); return await exportCurrent();
    case 'pdf': closePagesBackstage(); return await exportPdf();
    case 'print': closePagesBackstage(); window.print(); return true;
    default: return false;
  }
}

function recordSheetHistory() {
  if (state.app !== 'sheets') return;
  const recorded = sheetHistory.capture(workbookHistory, activeDoc());
  if (!recorded) setStatus('Undo history is paused for this large workbook to protect memory.');
}

function applySheetHistory(direction) {
  if (state.app !== 'sheets') return;
  const current = clone(activeDoc());
  const restored = direction === 'undo'
    ? sheetHistory.undo(workbookHistory, current)
    : sheetHistory.redo(workbookHistory, current);
  if (!restored) { setStatus(direction === 'undo' ? 'Nothing to undo' : 'Nothing to redo'); return; }
  state.docs.sheets = workbookModel.normalizeWorkbook(restored, defaults.sheets.cells);
  resetSheetSelection();
  persist();
  renderSheet();
  renderToolbar();
  setStatus(direction === 'undo' ? 'Change undone' : 'Change redone');
}

function selectedCellAddress() {
  return sheetNavigation.formatCellAddress(state.selectedCell.row, state.selectedCell.col);
}

function selectedCellStyle() {
  return cellFormatting.normalizeCellStyle(activeDoc().styles?.[selectedCellAddress()]);
}

function formattedCellValue(row, col) {
  const address = sheetNavigation.formatCellAddress(row, col);
  return cellFormatting.formatCellDisplay(String(cellNumeric(row, col) ?? ''), activeDoc().styles?.[address]);
}

function applyCellVisualStyle(input, row, col) {
  const address = sheetNavigation.formatCellAddress(row, col);
  const style = cellFormatting.normalizeCellStyle(activeDoc().styles?.[address]);
  input.style.fontWeight = style.bold ? '700' : '';
  input.style.fontStyle = style.italic ? 'italic' : '';
  input.style.textDecoration = style.underline ? 'underline' : '';
  input.style.fontFamily = style.fontFamily
    ? `"${style.fontFamily}", Inter, system-ui, sans-serif`
    : '';
  input.style.backgroundColor = style.fill || '';
  input.style.color = style.color || '';
}

function applySelectedCellStyle(changes) {
  const range = currentSheetRange();
  const currentStyles = activeDoc().styles || {};
  const nextStyles = cellFormatting.updateCellStylesInRange(currentStyles, range, changes);
  if (JSON.stringify(nextStyles) === JSON.stringify(currentStyles)) return;
  recordSheetHistory();
  activeDoc().styles = nextStyles;
  persist();
  renderSheet();
  renderToolbar();
  setStatus(selectedRangeStatus('Formatted', range));
}

function currentSheetRange() {
  return sheetRange.normalizeRange(state.selectedRange || {
    top: state.selectedCell.row, left: state.selectedCell.col,
    bottom: state.selectedCell.row, right: state.selectedCell.col
  });
}

function applySheetRangeHighlight() {
  const range = currentSheetRange();
  sheetWrap.querySelectorAll('input.grid-cell').forEach(input => {
    const row = Number(input.dataset.row), col = Number(input.dataset.col);
    const selected = row >= range.top && row <= range.bottom && col >= range.left && col <= range.right;
    input.classList.toggle('in-selected-range', selected);
    input.setAttribute('aria-selected', String(selected));
  });
}

function resetSheetSelection(row = 0, col = 0) {
  state.selectedCell = { row, col };
  state.selectionAnchor = { row, col };
  state.selectedRange = sheetRange.rangeFromCells(state.selectedCell, state.selectedCell);
  state.pendingMouseSelection = false;
  state.extendSelectionOnClick = false;
}

function selectedSheetClipboardGrid() {
  const range = currentSheetRange();
  const grid = sheetRange.extractRangeValues(activeDoc().cells || [], range);
  const active = document.activeElement;
  if (active && active.classList && active.classList.contains('grid-cell') && active.dataset.edited === 'true') {
    const row = Number(active.dataset.row), col = Number(active.dataset.col);
    if (row >= range.top && row <= range.bottom && col >= range.left && col <= range.right) {
      grid[row - range.top][col - range.left] = active.value;
    }
  }
  return grid;
}

function selectedRangeStatus(verb, range) {
  return range.rowCount === 1 && range.columnCount === 1
    ? verb + ' ' + sheetNavigation.formatCellAddress(range.top, range.left)
    : verb + ' ' + range.rowCount + ' rows × ' + range.columnCount + ' columns';
}

function selectedCellClipboardValue() {
  const { row, col } = state.selectedCell;
  const active = document.activeElement;
  if (active?.classList?.contains('grid-cell') &&
      Number(active.dataset.row) === row && Number(active.dataset.col) === col) {
    return active.value;
  }
  return cellRaw(row, col);
}

function writeSelectedCellToClipboard(event, value = selectedSheetClipboardGrid()) {
  if (state.app !== 'sheets' || !event.clipboardData) return false;
  event.clipboardData.setData('text/plain', sheetClipboard.serializeClipboardGrid(value));
  event.preventDefault();
  return true;
}

function cutSelectedSheetCell(event) {
  const range = currentSheetRange();
  const values = selectedSheetClipboardGrid();
  if (!writeSelectedCellToClipboard(event, values)) return;
  const active = document.activeElement;
  if (active && active.classList && active.classList.contains('grid-cell') && active.dataset.edited === 'true') {
    const row = Number(active.dataset.row), col = Number(active.dataset.col);
    activeDoc().cells[row][col] = active.value;
    active.dataset.edited = 'false';
  }
  recordSheetHistory();
  activeDoc().cells = sheetRange.clearRangeValues(activeDoc().cells || [], range);
  persist();
  refreshSheetAfterFilterableEdit();
  renderToolbar();
  updateSheetFormulaBar();
  setStatus(selectedRangeStatus('Cut', range));
}

function pasteIntoSelectedSheetCell(event) {
  if (state.app !== 'sheets' || !event.clipboardData) return;
  event.preventDefault();
  const clipboardTypes = Array.from(event.clipboardData.types || []);
  if (!clipboardTypes.includes('text/plain')) return;
  const text = event.clipboardData.getData('text/plain');
  try {
    const clipboardGrid = sheetClipboard.parseClipboardGrid(text);
    const range = currentSheetRange();
    const row = range.top, col = range.left;
    const activeInput = document.activeElement;
    const editedCell = activeInput?.classList?.contains('grid-cell') && activeInput.dataset.edited === 'true'
      ? { row: Number(activeInput.dataset.row), col: Number(activeInput.dataset.col), value: activeInput.value }
      : null;
    const sourceCells = activeDoc().cells.map(line => line.slice());
    if (editedCell) sourceCells[editedCell.row][editedCell.col] = editedCell.value;
    const nextCells = sheetClipboard.pasteClipboardGrid(sourceCells, row, col, clipboardGrid);
    const activeId = activeDoc().activeWorksheetId;
    const otherCellCount = activeDoc().worksheets
      .filter(sheet => sheet.id !== activeId)
      .reduce((total, sheet) => total + (sheet.cells || []).reduce((count, line) => count + line.length, 0), 0);
    const nextCellCount = nextCells.reduce((count, line) => count + line.length, 0);
    if (otherCellCount + nextCellCount > sheetNavigation.MAX_SHEET_CELLS) {
      throw new RangeError('The paste would exceed the 250,000-cell workbook limit.');
    }
    if (editedCell) activeDoc().cells[editedCell.row][editedCell.col] = editedCell.value;
    recordSheetHistory();
    if (editedCell) activeInput.dataset.edited = 'false';
    activeDoc().cells = nextCells;
    persist();
    renderSheet();
    renderToolbar();
    const targetInput = sheetWrap.querySelector(`input.grid-cell[data-row="${row}"][data-col="${col}"]`);
    targetInput?.focus({ preventScroll: true });
    const columns = clipboardGrid.reduce((maximum, line) => Math.max(maximum, line.length), 0);
    setStatus(`Pasted ${clipboardGrid.length} rows × ${columns} columns at ${sheetNavigation.formatCellAddress(row, col)}`);
  } catch (error) {
    setStatus(`Paste failed: ${error.message}`);
  }
}

function clearSelectedCellStyle() {
  const range = currentSheetRange();
  const currentStyles = activeDoc().styles || {};
  const nextStyles = cellFormatting.removeCellStylesInRange(currentStyles, range);
  if (Object.keys(nextStyles).length === Object.keys(currentStyles).length) return;
  recordSheetHistory();
  activeDoc().styles = nextStyles;
  persist();
  renderSheet();
  renderToolbar();
  setStatus(selectedRangeStatus('Formatting cleared from', range));
}

function addCellStyleSelect(container, labelText, options, value, onChange) {
  const wrapper = document.createElement('label');
  wrapper.className = 'sheet-format-control';
  wrapper.textContent = labelText;
  const select = document.createElement('select');
  select.setAttribute('aria-label', labelText);
  options.forEach(([optionValue, optionLabel]) => {
    const option = document.createElement('option');
    option.value = optionValue;
    option.textContent = optionLabel;
    select.append(option);
  });
  select.value = value;
  select.addEventListener('change', () => onChange(select.value));
  wrapper.append(select);
  container.append(wrapper);
  return select;
}

function updateSheetFormulaBar() {
  if (state.app !== 'sheets') return;
  const nameBox = $('sheet-name-box');
  const formula = $('formula-input');
  const address = sheetNavigation.formatCellAddress(state.selectedCell.row, state.selectedCell.col);
  if (nameBox && document.activeElement !== nameBox) nameBox.value = address;
  if (formula && document.activeElement !== formula) formula.value = cellRaw(state.selectedCell.row, state.selectedCell.col);
  const selection = $('sheet-status-selection');
  if (selection) {
    const range = currentSheetRange();
    const start = sheetNavigation.formatCellAddress(range.top, range.left);
    const end = sheetNavigation.formatCellAddress(range.bottom, range.right);
    selection.textContent = range.cellCount > 1 ? `Range ${start}:${end} · ${range.cellCount} cells` : `Cell ${address}`;
  }
  const dimensions = $('sheet-status-size');
  if (dimensions) {
    const rows = activeDoc().cells || [];
    dimensions.textContent = `${rows.length} rows × ${rows.reduce((maximum, row) => Math.max(maximum, row.length), 12)} columns`;
  }
  const zoom = $('sheet-zoom-value');
  if (zoom) zoom.textContent = `${state.sheetZoom}%`;
}

function jumpToSheetCell(reference) {
  let target;
  try {
    target = sheetNavigation.parseCellAddress(reference);
    sheetNavigation.ensureCellExists(activeDoc().cells, target.row, target.col);
  } catch (error) {
    setStatus(error.message);
    return false;
  }
  resetSheetSelection(target.row, target.col);
  persist();
  renderSheet();
  renderToolbar();
  const input = sheetWrap.querySelector(`input[data-row="${target.row}"][data-col="${target.col}"]`);
  if (input) {
    input.focus({ preventScroll: true });
    input.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  updateSheetFormulaBar();
  setStatus(`Selected ${sheetNavigation.formatCellAddress(target.row, target.col)}`);
  return true;
}
const ribbonTabs = {
  pages: ['home', 'insert', 'layout', 'review', 'view'],
  sheets: ['home', 'insert', 'formulas', 'data', 'view'],
  slides: ['home', 'insert', 'design', 'slideShow', 'view'],
  notes: ['home', 'insert', 'view']
};

function fillSelectedRangeDown() {
  const range = currentSheetRange();
  if (range.rowCount < 2) { setStatus('Select at least two rows to Fill Down.'); return; }
  try {
    const cells = sheetFill.fillRangeDown(activeDoc().cells || [], range);
    const styles = cellFormatting.fillCellStylesDown(activeDoc().styles || {}, range);
    const otherCellCount = activeDoc().worksheets
      .filter(sheet => sheet.id !== activeDoc().activeWorksheetId)
      .reduce((total, sheet) => total + (sheet.cells || []).reduce((count, line) => count + line.length, 0), 0);
    const nextCellCount = cells.reduce((count, line) => count + line.length, 0);
    if (otherCellCount + nextCellCount > sheetNavigation.MAX_SHEET_CELLS) {
      throw new RangeError('Fill Down would exceed the 250,000-cell workbook limit.');
    }
    recordSheetHistory();
    activeDoc().cells = cells;
    activeDoc().styles = styles;
    persist();
    renderSheet();
    renderToolbar();
    setStatus(selectedRangeStatus('Filled down', range));
  } catch (error) { setStatus('Fill Down failed: ' + error.message); }
}

function fillSelectedRangeRight() {
  const range = currentSheetRange();
  if (range.columnCount < 2) { setStatus('Select at least two columns to Fill Right.'); return; }
  try {
    const cells = sheetFill.fillRangeRight(activeDoc().cells || [], range);
    const styles = cellFormatting.fillCellStylesRight(activeDoc().styles || {}, range);
    const otherCellCount = activeDoc().worksheets
      .filter(sheet => sheet.id !== activeDoc().activeWorksheetId)
      .reduce((total, sheet) => total + (sheet.cells || []).reduce((count, line) => count + line.length, 0), 0);
    const nextCellCount = cells.reduce((count, line) => count + line.length, 0);
    if (otherCellCount + nextCellCount > sheetNavigation.MAX_SHEET_CELLS) {
      throw new RangeError('Fill Right would exceed the 250,000-cell workbook limit.');
    }
    recordSheetHistory();
    activeDoc().cells = cells;
    activeDoc().styles = styles;
    persist();
    renderSheet();
    renderToolbar();
    setStatus(selectedRangeStatus('Filled right', range));
  } catch (error) { setStatus('Fill Right failed: ' + error.message); }
}

function resolveSheetFilterValue({ row, col }) {
  return cellNumeric(row, col);
}

function visibleSheetRowIndexes() {
  return sheetDataTools.getVisibleRowIndexes(activeDoc().cells || [], activeDoc().autoFilter || sheetDataTools.createAutoFilterState(), {
    resolveValue: resolveSheetFilterValue
  });
}

function keepSelectedSheetCellVisible() {
  const visibleRows = visibleSheetRowIndexes();
  if (visibleRows.includes(state.selectedCell.row)) return false;
  const nextRow = visibleRows.find(row => row > 0) ?? visibleRows[0] ?? 0;
  resetSheetSelection(nextRow, state.selectedCell.col);
  return true;
}

function refreshSheetAfterFilterableEdit() {
  if (!activeDoc().autoFilter?.enabled) {
    refreshSheetValues();
    return false;
  }
  const moved = keepSelectedSheetCellVisible();
  if (moved) {
    renderSheet();
    renderToolbar();
    const target = sheetWrap.querySelector(
      'input.grid-cell[data-row="' + state.selectedCell.row + '"][data-col="' + state.selectedCell.col + '"]'
    );
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    updateSheetFormulaBar();
    return true;
  }
  refreshSheetValues();
  return false;
}

function toggleSheetAutoFilter() {
  const current = sheetDataTools.normalizeAutoFilterState(activeDoc().autoFilter);
  recordSheetHistory();
  activeDoc().autoFilter = sheetDataTools.setAutoFilterEnabled(current, !current.enabled);
  state.sheetFilterMenuColumn = null;
  if (current.enabled) state.sheetFilterSearch = '';
  keepSelectedSheetCellVisible();
  persist();
  renderSheet();
  renderToolbar();
  setStatus(activeDoc().autoFilter.enabled ? 'Filters are on for this worksheet' : 'Filters are off for this worksheet');
}

function clearAllSheetFilters() {
  const current = sheetDataTools.normalizeAutoFilterState(activeDoc().autoFilter);
  if (!Object.keys(current.filters).length) {
    setStatus('There are no active column filters to clear');
    return;
  }
  recordSheetHistory();
  activeDoc().autoFilter = sheetDataTools.clearAllColumnFilters(current);
  state.sheetFilterMenuColumn = null;
  state.sheetFilterSearch = '';
  keepSelectedSheetCellVisible();
  persist();
  renderSheet();
  renderToolbar();
  setStatus('All column filters cleared');
}

function clearSheetColumnFilter(column) {
  recordSheetHistory();
  activeDoc().autoFilter = sheetDataTools.clearColumnFilter(activeDoc().autoFilter, column);
  state.sheetFilterMenuColumn = null;
  state.sheetFilterSearch = '';
  keepSelectedSheetCellVisible();
  persist();
  renderSheet();
  renderToolbar();
  focusSheetFilterTrigger(column);
  setStatus('Filter cleared for column ' + letter(column));
}

function applySheetColumnFilter(column) {
  const values = state.sheetFilterValues;
  const selected = [...state.sheetPendingFilterValues];
  const allSelected = selected.length === values.length && values.every(value => state.sheetPendingFilterValues.has(value));
  recordSheetHistory();
  activeDoc().autoFilter = allSelected
    ? sheetDataTools.clearColumnFilter(activeDoc().autoFilter, column)
    : sheetDataTools.setColumnFilter(activeDoc().autoFilter, column, selected);
  state.sheetFilterMenuColumn = null;
  state.sheetFilterSearch = '';
  keepSelectedSheetCellVisible();
  persist();
  renderSheet();
  renderToolbar();
  focusSheetFilterTrigger(column);
  const activeFilters = Object.keys(activeDoc().autoFilter.filters).length;
  const visibleCount = Math.max(0, visibleSheetRowIndexes().length - 1);
  const dataCount = Math.max(0, (activeDoc().cells || []).length - 1);
  setStatus('Showing ' + visibleCount + ' of ' + dataCount + ' data rows · ' + activeFilters + ' column filter' + (activeFilters === 1 ? '' : 's'));
}

function openSheetFilterMenu(column) {
  if (!activeDoc().autoFilter?.enabled) {
    setStatus('Turn on Filter from the Data tab first');
    return;
  }
  const values = sheetDataTools.getUniqueColumnValues(activeDoc().cells || [], column, {
    resolveValue: resolveSheetFilterValue
  });
  const filters = sheetDataTools.normalizeAutoFilterState(activeDoc().autoFilter).filters;
  const hasSelection = Object.prototype.hasOwnProperty.call(filters, String(column));
  state.sheetFilterMenuColumn = column;
  state.sheetFilterValues = values;
  state.sheetPendingFilterValues = new Set(hasSelection ? filters[String(column)] : values);
  state.sheetFilterSearch = '';
  renderSheet();
  const search = sheetWrap.querySelector('.sheet-filter-search');
  search?.focus({ preventScroll: true });
}

function focusSheetFilterTrigger(column) {
  const trigger = sheetWrap.querySelector('.sheet-filter-trigger[data-column="' + column + '"]');
  trigger?.focus({ preventScroll: true });
}

function closeSheetFilterMenu() {
  const column = state.sheetFilterMenuColumn;
  state.sheetFilterMenuColumn = null;
  state.sheetFilterSearch = '';
  renderSheet();
  if (column !== null) focusSheetFilterTrigger(column);
}

function renderSheetFilterMenu(cell, column) {
  if (state.sheetFilterMenuColumn !== column) return;
  const menu = document.createElement('div');
  menu.className = 'sheet-filter-menu';
  menu.setAttribute('role', 'group');
  menu.setAttribute('aria-label', 'Filter options for column ' + letter(column));
  menu.addEventListener('click', event => event.stopPropagation());
  menu.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeSheetFilterMenu();
    }
  });

  const heading = document.createElement('div');
  heading.className = 'sheet-filter-heading';
  heading.textContent = 'Filter ' + letter(column);
  const search = document.createElement('input');
  search.className = 'sheet-filter-search';
  search.type = 'search';
  search.placeholder = 'Search values';
  search.setAttribute('aria-label', 'Search values in column ' + letter(column));
  search.value = state.sheetFilterSearch;
  const actions = document.createElement('div');
  actions.className = 'sheet-filter-selection-actions';
  const selectAll = document.createElement('button');
  selectAll.type = 'button';
  selectAll.className = 'sheet-filter-link';
  selectAll.textContent = 'Select all';
  const selectNone = document.createElement('button');
  selectNone.type = 'button';
  selectNone.className = 'sheet-filter-link';
  selectNone.textContent = 'Clear selection';
  actions.append(selectAll, selectNone);

  const status = document.createElement('div');
  status.className = 'sheet-filter-count';
  status.setAttribute('role', 'status');
  const options = document.createElement('div');
  options.className = 'sheet-filter-options';
  const footer = document.createElement('div');
  footer.className = 'sheet-filter-footer';
  const clear = document.createElement('button');
  clear.type = 'button';
  clear.className = 'sheet-filter-menu-button secondary';
  clear.textContent = 'Clear filter';
  clear.disabled = !Object.prototype.hasOwnProperty.call(activeDoc().autoFilter?.filters || {}, String(column));
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className = 'sheet-filter-menu-button secondary';
  cancel.textContent = 'Cancel';
  const apply = document.createElement('button');
  apply.type = 'button';
  apply.className = 'sheet-filter-menu-button primary';
  apply.textContent = 'Apply';
  footer.append(clear, cancel, apply);

  function updateStatus(matchCount) {
    status.textContent = state.sheetPendingFilterValues.size + ' selected · ' + matchCount + ' values';
  }
  function renderOptions() {
    options.replaceChildren();
    const query = search.value.trim().toLocaleLowerCase();
    const matches = state.sheetFilterValues.filter(value =>
      (value === '' ? '(Blanks)' : value).toLocaleLowerCase().includes(query)
    );
    matches.slice(0, 200).forEach(value => {
      const label = document.createElement('label');
      label.className = 'sheet-filter-option';
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = state.sheetPendingFilterValues.has(value);
      checkbox.setAttribute('aria-label', value === '' ? '(Blanks)' : value);
      checkbox.addEventListener('change', () => {
        if (checkbox.checked) state.sheetPendingFilterValues.add(value);
        else state.sheetPendingFilterValues.delete(value);
        updateStatus(matches.length);
      });
      const optionLabel = document.createElement('span');
      optionLabel.textContent = value === '' ? '(Blanks)' : value;
      label.append(checkbox, optionLabel);
      options.append(label);
    });
    if (matches.length > 200) {
      const limit = document.createElement('div');
      limit.className = 'sheet-filter-limit';
      limit.textContent = 'Showing 200 of ' + matches.length + ' matches. Search to narrow the list.';
      options.append(limit);
    }
    if (!matches.length) {
      const empty = document.createElement('div');
      empty.className = 'sheet-filter-empty';
      empty.textContent = 'No matching values';
      options.append(empty);
    }
    updateStatus(matches.length);
  }
  search.addEventListener('input', () => {
    state.sheetFilterSearch = search.value;
    renderOptions();
  });
  selectAll.addEventListener('click', () => {
    state.sheetPendingFilterValues = new Set(state.sheetFilterValues);
    renderOptions();
  });
  selectNone.addEventListener('click', () => {
    state.sheetPendingFilterValues = new Set();
    renderOptions();
  });
  clear.addEventListener('click', () => clearSheetColumnFilter(column));
  cancel.addEventListener('click', closeSheetFilterMenu);
  apply.addEventListener('click', () => applySheetColumnFilter(column));

  menu.append(heading, search, actions, status, options, footer);
  cell.append(menu);
  renderOptions();
}

function allOtherWorksheetTables(doc, activeWorksheetId = doc.activeWorksheetId) {
  return (doc.worksheets || [])
    .filter(sheet => sheet.id !== activeWorksheetId)
    .flatMap(sheet => Array.isArray(sheet.tables) ? sheet.tables : []);
}

function selectedStructuredTable() {
  return sheetTables.findTableAtCell(
    activeDoc().tables || [],
    state.selectedCell.row,
    state.selectedCell.col
  );
}

function createStructuredTable() {
  const doc = activeDoc();
  const range = currentSheetRange();
  if (range.rowCount < 2) {
    setStatus('Select a header row and at least one data row before formatting as a table');
    return;
  }
  const existingTables = allOtherWorksheetTables(doc);
  const defaultName = 'Table' + (existingTables.length + (doc.tables || []).length + 1);
  const requestedName = window.prompt('Table name', defaultName);
  if (requestedName === null) return;
  try {
    recordSheetHistory();
    const table = sheetTables.createWorkbookTable(doc, range, requestedName);
    persist();
    renderSheet();
    renderToolbar();
    setStatus('Created table ' + table.name + ' · ' + table.columns.length + ' columns');
  } catch (error) {
    setStatus(error.message);
  }
}

function renameStructuredTable() {
  const doc = activeDoc();
  const table = selectedStructuredTable();
  if (!table) {
    setStatus('Select a cell inside a table first');
    return;
  }
  const requestedName = window.prompt('Table name', table.name);
  if (requestedName === null) return;
  try {
    recordSheetHistory();
    const renamed = sheetTables.renameWorkbookTable(doc, table.id, requestedName);
    persist();
    renderSheet();
    renderToolbar();
    setStatus('Renamed table to ' + renamed.name);
  } catch (error) {
    setStatus(error.message);
  }
}

function convertStructuredTableToRange() {
  const doc = activeDoc();
  const table = selectedStructuredTable();
  if (!table) {
    setStatus('Select a cell inside a table first');
    return;
  }
  if (!window.confirm('Convert ' + table.name + ' to a normal cell range? Your cell values and formatting will remain.')) return;
  recordSheetHistory();
  sheetTables.removeWorkbookTable(doc, table.id);
  persist();
  renderSheet();
  renderToolbar();
  setStatus('Converted ' + table.name + ' to a normal range. Cell values and formatting were kept.');
}

function renameWorksheetFromPrompt(worksheetId) {
  const worksheet = activeDoc().worksheets.find(sheet => sheet.id === worksheetId);
  if (!worksheet) return;
  const requestedName = window.prompt('Worksheet name', worksheet.name);
  if (requestedName === null) return;
  try {
    recordSheetHistory();
    workbookModel.renameWorksheet(activeDoc(), worksheetId, requestedName);
    renderSheetTabs();
    renderSheet();
    renderToolbar();
    persist();
  } catch (error) { window.alert(error.message); }
}

function deleteWorksheetWithConfirmation(worksheetId) {
  const worksheet = activeDoc().worksheets.find(sheet => sheet.id === worksheetId);
  if (!worksheet) return;
  if (!window.confirm(`Delete the worksheet “${worksheet.name}”? This cannot be undone.`)) return;
  try {
    recordSheetHistory();
    workbookModel.deleteWorksheet(activeDoc(), worksheetId);
    resetSheetSelection();
    renderSheet();
    renderToolbar();
    persist();
  } catch (error) { window.alert(error.message); }
}

function renderSheetTabs() {
  const container = $('sheet-tabs');
  if (!container) return;
  const doc = activeDoc();
  const worksheets = Array.isArray(doc.worksheets) ? doc.worksheets : [];
  container.innerHTML = '';
  const list = document.createElement('div');
  list.className = 'sheet-tab-list';
  list.setAttribute('role', 'tablist');
  list.setAttribute('aria-label', 'Worksheets');
  let draggedWorksheetId = '';
  worksheets.forEach((worksheet, index) => {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'sheet-tab';
    tab.textContent = worksheet.name;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-selected', String(worksheet.id === doc.activeWorksheetId));
    tab.setAttribute('aria-controls', 'sheet-wrap');
    tab.title = 'Drag to reorder. Double-click or use Rename to change this worksheet name.';
    tab.draggable = true;
    tab.addEventListener('click', () => {
      if (worksheet.id === doc.activeWorksheetId) return;
      workbookModel.activateWorksheet(doc, worksheet.id);
      resetSheetSelection();
      renderSheet();
      renderToolbar();
      persist();
    });
    tab.addEventListener('dblclick', () => renameWorksheetFromPrompt(worksheet.id));
    tab.addEventListener('keydown', event => {
      if (event.key === 'F2') { event.preventDefault(); renameWorksheetFromPrompt(worksheet.id); }
    });
    tab.addEventListener('dragstart', event => {
      draggedWorksheetId = worksheet.id;
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', worksheet.id);
      tab.classList.add('dragging');
    });
    tab.addEventListener('dragend', () => { draggedWorksheetId = ''; tab.classList.remove('dragging'); });
    tab.addEventListener('dragover', event => { event.preventDefault(); event.dataTransfer.dropEffect = 'move'; });
    tab.addEventListener('drop', event => {
      event.preventDefault();
      const movedId = draggedWorksheetId || event.dataTransfer.getData('text/plain');
      if (!movedId || movedId === worksheet.id) return;
      const from = doc.worksheets.findIndex(item => item.id === movedId);
      if (from < 0) return;
      recordSheetHistory();
      workbookModel.moveWorksheet(doc, movedId, index);
      renderSheetTabs();
      persist();
    });
    list.append(tab);
  });
  const actions = document.createElement('div');
  actions.className = 'sheet-tab-actions';
  const add = document.createElement('button');
  add.type = 'button'; add.className = 'sheet-tab-action'; add.textContent = '+ Sheet';
  add.setAttribute('aria-label', 'Add worksheet');
  add.disabled = worksheets.length >= workbookModel.MAX_WORKSHEETS;
  add.title = add.disabled
    ? `A workbook can contain up to ${workbookModel.MAX_WORKSHEETS} worksheets`
    : 'Add worksheet';
  add.addEventListener('click', () => {
    recordSheetHistory();
    workbookModel.addWorksheet(doc);
    resetSheetSelection();
    renderSheet(); renderToolbar(); persist();
  });
  const rename = document.createElement('button');
  rename.type = 'button'; rename.className = 'sheet-tab-action'; rename.textContent = 'Rename';
  rename.addEventListener('click', () => renameWorksheetFromPrompt(doc.activeWorksheetId));
  const remove = document.createElement('button');
  remove.type = 'button'; remove.className = 'sheet-tab-action'; remove.textContent = 'Delete';
  remove.disabled = worksheets.length <= 1;
  remove.addEventListener('click', () => deleteWorksheetWithConfirmation(doc.activeWorksheetId));
  actions.append(add, rename, remove);
  container.append(list, actions);
}

function navigateSheetCell(input, event) {
  const row = Number(input.dataset.row);
  const col = Number(input.dataset.col);
  if ((event.ctrlKey || event.metaKey) && ['z', 'y'].includes(event.key.toLowerCase())) {
    event.preventDefault();
    if (input.dataset.edited === 'true') {
      setCell(row, col, input.value);
      input.dataset.edited = 'false';
    }
    applySheetHistory(event.key.toLowerCase() === 'z' && !event.shiftKey ? 'undo' : 'redo');
    return true;
  }
  const target = sheetNavigation.getKeyboardNavigationTarget({
    row,
    col,
    key: event.key,
    shiftKey: event.shiftKey,
    value: input.value,
    selectionStart: input.selectionStart,
    selectionEnd: input.selectionEnd
  });
  if (!target) return false;

  event.preventDefault();
  if (input.dataset.edited === 'true') {
    setCell(row, col, input.value);
    input.dataset.edited = 'false';
  }

  const nextTarget = { ...target };
  const filterState = sheetDataTools.normalizeAutoFilterState(activeDoc().autoFilter);
  if (filterState.enabled) {
    const visibleRows = visibleSheetRowIndexes();
    if (!visibleRows.includes(nextTarget.row)) {
      const direction = nextTarget.row > row ? 1 : -1;
      let candidates = direction > 0
        ? visibleRows.filter(visibleRow => visibleRow > row)
        : visibleRows.filter(visibleRow => visibleRow < row).reverse();
      if (!candidates.length && nextTarget.row === row) {
        candidates = visibleRows
          .filter(visibleRow => visibleRow > 0)
          .sort((left, right) => Math.abs(left - row) - Math.abs(right - row));
      }
      if (!candidates.length) {
        event.preventDefault();
        keepSelectedSheetCellVisible();
        renderSheet();
        setStatus('No more visible rows in that direction');
        return true;
      }
      nextTarget.row = candidates[0];
    }
  }

  try {
    sheetNavigation.ensureCellExists(activeDoc().cells, nextTarget.row, nextTarget.col);
  } catch (error) {
    setStatus(error.message);
    return true;
  }

  resetSheetSelection(nextTarget.row, nextTarget.col);
  let next = sheetWrap.querySelector('input.grid-cell[data-row="' + nextTarget.row + '"][data-col="' + nextTarget.col + '"]');
  if (!next) {
    renderSheet();
    next = sheetWrap.querySelector('input.grid-cell[data-row="' + nextTarget.row + '"][data-col="' + nextTarget.col + '"]');
  }
  persist();
  renderToolbar();
  if (next) {
    next.focus({ preventScroll: true });
    next.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  updateSheetFormulaBar();
  return true;
}

function addSlideFontFamilySelect(container) {
  const doc = activeDoc();
  const slide = doc.slides?.[doc.current];
  if (!slide) return null;

  const wrapper = document.createElement('label');
  wrapper.className = 'slide-font-setting';
  wrapper.textContent = 'Font family';
  const select = document.createElement('select');
  select.className = 'slide-font-family-select';
  select.setAttribute('aria-label', 'Slide font family');

  const themeDefault = document.createElement('option');
  themeDefault.value = '';
  themeDefault.textContent = 'Theme default (Inter)';
  select.append(themeDefault);

  slideTypography.FONT_FAMILIES.forEach(family => {
    const option = document.createElement('option');
    option.value = family;
    option.textContent = ['Aptos', 'Aptos Display', 'Aptos Mono', 'Aptos Narrow', 'Aptos Serif'].includes(family)
      ? family + ' (local system only)'
      : family;
    select.append(option);
  });

  select.value = slideTypography.getSlideFontFamily(slide) || '';
  select.addEventListener('change', () => {
    const currentDoc = activeDoc();
    const currentIndex = currentDoc.current;
    const currentSlide = currentDoc.slides[currentIndex];
    currentDoc.slides[currentIndex] = slideTypography.setSlideFontFamily(currentSlide, select.value);
    persist();
    renderSlides();
    setStatus(select.value ? select.value + ' selected for this slide' : 'Theme font restored for this slide');
  });
  wrapper.append(select);
  container.append(wrapper);
  return select;
}

function addSlideLayoutSelect(container) {
  const doc = activeDoc();
  const slide = doc.slides?.[doc.current];
  if (!slide) return null;

  const wrapper = document.createElement('label');
  wrapper.className = 'slide-layout-setting';
  wrapper.textContent = t('slides.layout');
  const select = document.createElement('select');
  select.className = 'slide-layout-select';
  select.setAttribute('aria-label', t('slides.layout'));

  const options = [
    ['title-slide', t('slides.layoutTitleSlide')],
    ['title-and-content', t('slides.layoutTitleContent')],
    ['section-header', t('slides.layoutSectionHeader')]
  ];
  options.forEach(([value, label]) => {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = label;
    select.append(option);
  });
  select.value = slide.layout || slideService.DEFAULT_SLIDE_LAYOUT;
  select.addEventListener('change', () => {
    const currentDoc = activeDoc();
    const currentSlide = currentDoc.slides[currentDoc.current];
    try {
      slideService.setSlideLayout(currentSlide, select.value);
      persist();
      renderSlides();
      setStatus(t('slides.layoutApplied'));
    } catch (error) {
      select.value = currentSlide.layout || slideService.DEFAULT_SLIDE_LAYOUT;
      setStatus(error.message || t('slides.layoutFailed'));
    }
  });
  wrapper.append(select);
  container.append(wrapper);
  return select;
}

function selectedSlideObject(slide = activeDoc().slides?.[activeDoc().current]) {
  return slide?.objects?.find(item => item.id === state.selectedSlideObjectId) || null;
}

function selectedSlideObjects(slide = activeDoc().slides?.[activeDoc().current]) {
  const ids = new Set(state.selectedSlideObjectIds || []);
  return (slide?.objects || []).filter(item => ids.has(item.id));
}

function selectSlideShape(id, event) {
  const doc = activeDoc();
  const slide = doc.slides[doc.current];
  const object = slide.objects.find(item => item.id === id);
  if (!object) return;
  const multi = !!(event && (event.shiftKey || event.ctrlKey || event.metaKey));
  let ids;
  if (multi) {
    ids = [...(state.selectedSlideObjectIds || [])];
    ids = ids.includes(id) ? ids.filter(value => value !== id) : [...ids, id];
  } else if (object.groupId) {
    ids = slide.objects.filter(item => item.groupId === object.groupId).map(item => item.id);
  } else {
    ids = [id];
  }
  state.selectedSlideObjectIds = ids;
  state.selectedSlideObjectId = ids.includes(id) ? id : (ids[ids.length - 1] || null);
  state.selectedSlideObjectSlideId = slide.id;
  renderSlides();
}

function toggleSlideObjectSelection(id, checked) {
  const slide = activeDoc().slides[activeDoc().current];
  if (!slide.objects.some(item => item.id === id)) return;
  const ids = new Set(state.selectedSlideObjectIds || []);
  if (checked) ids.add(id); else ids.delete(id);
  state.selectedSlideObjectIds = [...ids];
  state.selectedSlideObjectId = checked ? id : (state.selectedSlideObjectIds.at(-1) || null);
  state.selectedSlideObjectSlideId = slide.id;
  renderSlides();
}

function insertSlideShape(type, geometry = {}) {
  const doc = activeDoc();
  const slide = doc.slides[doc.current];
  try {
    const shape = slideObjectsService.createSlideObject(slide, type, geometry);
    state.selectedSlideObjectId = shape.id;
    state.selectedSlideObjectIds = [shape.id];
    state.selectedSlideObjectSlideId = slide.id;
    persist();
    renderSlides();
    renderToolbar();
    setStatus(t('slides.shapeInserted'));
  } catch (error) {
    setStatus(error.message || t('slides.shapeInsertFailed'));
  }
}

function insertSlideConnector() {
  const doc = activeDoc();
  const slide = doc.slides[doc.current];
  try {
    const connector = slideObjectsService.createSlideConnector(slide, {
      startX: 300, startY: 360, endX: 900, endY: 360,
      label: t('slides.connector')
    });
    state.selectedSlideObjectId = connector.id;
    state.selectedSlideObjectIds = [connector.id];
    state.selectedSlideObjectSlideId = slide.id;
    persist();
    renderSlides();
    renderToolbar();
    setStatus(t('slides.connectorInserted'));
  } catch (error) {
    setStatus(error.message || t('slides.connectorInsertFailed'));
  }
}

function groupSelectedSlideObjects() {
  const slide = activeDoc().slides[activeDoc().current];
  try {
    const groupId = slideObjectsService.groupSlideObjects(slide, state.selectedSlideObjectIds || []);
    state.selectedSlideObjectIds = slide.objects.filter(item => item.groupId === groupId).map(item => item.id);
    state.selectedSlideObjectId = state.selectedSlideObjectIds[0] || null;
    persist();
    renderSlides();
    setStatus(t('slides.objectsGrouped'));
  } catch (error) {
    setStatus(error.message || t('slides.groupFailed'));
  }
}

function ungroupSelectedSlideObjects() {
  const slide = activeDoc().slides[activeDoc().current];
  try {
    const count = slideObjectsService.ungroupSlideObjects(slide, state.selectedSlideObjectIds || []);
    persist();
    renderSlides();
    setStatus(count ? t('slides.objectsUngrouped') : t('slides.noGroupSelected'));
  } catch (error) {
    setStatus(error.message || t('slides.ungroupFailed'));
  }
}

function deleteSelectedSlideShape() {
  const slide = activeDoc().slides[activeDoc().current];
  const ids = state.selectedSlideObjectIds?.length ? [...state.selectedSlideObjectIds] : [state.selectedSlideObjectId].filter(Boolean);
  if (!ids.length) return;
  try {
    for (const id of ids) {
      if (slide.objects.some(item => item.id === id)) slideObjectsService.deleteSlideObject(slide, id);
    }
    state.selectedSlideObjectId = null;
    state.selectedSlideObjectIds = [];
    state.selectedSlideObjectSlideId = null;
    persist();
    renderSlides();
    renderToolbar();
    setStatus(t('slides.shapeDeleted'));
  } catch (error) {
    setStatus(error.message || t('slides.shapeDeleteFailed'));
  }
}

function moveSelectedSlideShape(direction) {
  const slide = activeDoc().slides[activeDoc().current];
  const shape = selectedSlideObject(slide);
  if (!shape) return;
  try {
    slideObjectsService.moveSlideObject(slide, shape.id, direction);
    persist();
    renderSlides();
  } catch (error) {
    setStatus(error.message || t('slides.shapeMoveFailed'));
  }
}

function updateSelectedSlideShape(id, patch, input) {
  const slide = activeDoc().slides[activeDoc().current];
  const keys = Object.keys(patch);
  try {
    const item = slide.objects.find(object => object.id === id);
    if (!item) throw new Error(t('slides.shapeUpdateFailed'));
    if (item.groupId && item.type === 'connector'
      && ['startX', 'startY', 'endX', 'endY'].every(key => Object.prototype.hasOwnProperty.call(patch, key))) {
      slideObjectsService.moveSlideObjectGroup(slide, id, patch.startX - item.startX, patch.startY - item.startY);
    } else if (item.groupId && item.type !== 'connector'
      && Object.prototype.hasOwnProperty.call(patch, 'x') && Object.prototype.hasOwnProperty.call(patch, 'y')
      && keys.every(key => key === 'x' || key === 'y')) {
      slideObjectsService.moveSlideObjectGroup(slide, id, patch.x - item.x, patch.y - item.y);
    } else {
      slideObjectsService.updateSlideObject(slide, id, patch);
    }
    persist();
    renderSlides();
  } catch (error) {
    if (input) {
      const item = slide.objects.find(object => object.id === id);
      input.value = String(item?.[keys[0]] ?? '');
    }
    setStatus(error.message || t('slides.shapeUpdateFailed'));
    renderSlides();
  }
}

function renderSlideObjectControls(slide, container) {
  const panel = document.createElement('section');
  panel.className = 'slide-object-controls';
  panel.setAttribute('aria-label', t('slides.shapeControls'));
  const heading = document.createElement('h2');
  heading.textContent = t('slides.shapeControls');
  panel.append(heading);

  const selectedIds = new Set(state.selectedSlideObjectIds || []);
  const list = document.createElement('div');
  list.className = 'slide-object-list';
  list.setAttribute('role', 'group');
  list.setAttribute('aria-label', t('slides.insertedShapes'));
  (slide.objects || []).forEach(item => {
    const row = document.createElement('div');
    row.className = 'slide-object-row';
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = selectedIds.has(item.id);
    checkbox.setAttribute('aria-label', t('slides.selectObject').replace('{name}', item.label || item.type));
    checkbox.addEventListener('change', () => toggleSlideObjectSelection(item.id, checkbox.checked));
    const select = document.createElement('button');
    select.type = 'button';
    select.className = 'slide-object-select';
    select.textContent = item.label || t('slides.shape' + item.type[0].toUpperCase() + item.type.slice(1));
    select.setAttribute('aria-pressed', selectedIds.has(item.id) ? 'true' : 'false');
    select.addEventListener('click', event => selectSlideShape(item.id, event));
    row.append(checkbox, select);
    if (item.groupId) {
      const group = document.createElement('span');
      group.className = 'slide-object-group-label';
      group.textContent = t('slides.grouped');
      row.append(group);
    }
    list.append(row);
  });
  panel.append(list);

  const selected = selectedSlideObject(slide);
  const selectedItems = selectedSlideObjects(slide);
  const actions = document.createElement('div');
  actions.className = 'slide-object-actions';
  const addAction = (labelKey, action) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'slide-object-action';
    button.textContent = t(labelKey);
    button.addEventListener('click', action);
    actions.append(button);
  };
  if (selectedItems.length >= 2) addAction('slides.groupSelected', groupSelectedSlideObjects);
  if (selectedItems.some(item => item.groupId)) addAction('slides.ungroupSelected', ungroupSelectedSlideObjects);
  if (selected) {
    addAction('slides.moveShapeBackward', () => moveSelectedSlideShape('backward'));
    addAction('slides.moveShapeForward', () => moveSelectedSlideShape('forward'));
    addAction('slides.deleteShape', deleteSelectedSlideShape);
  }
  if (actions.childElementCount) panel.append(actions);

  if (selected) {
    const fields = document.createElement('div');
    fields.className = 'slide-object-fields';
    const addField = (key, labelKey, type, min, max) => {
      const label = document.createElement('label');
      label.textContent = t(labelKey);
      const input = document.createElement('input');
      input.type = type;
      input.value = selected[key];
      if (min !== undefined) input.min = String(min);
      if (max !== undefined) input.max = String(max);
      input.step = key === 'rotation' ? '0.1' : '1';
      input.addEventListener('change', () => updateSelectedSlideShape(selected.id, {
        [key]: type === 'color' ? input.value.toUpperCase() : Number(input.value)
      }, input));
      label.append(input);
      fields.append(label);
    };
    if (selected.type === 'connector') {
      addField('startX', 'slides.connectorStartX', 'number', 0, 1280);
      addField('startY', 'slides.connectorStartY', 'number', 0, 720);
      addField('endX', 'slides.connectorEndX', 'number', 0, 1280);
      addField('endY', 'slides.connectorEndY', 'number', 0, 720);
      addField('stroke', 'slides.connectorColour', 'color');
      addField('strokeWidth', 'slides.connectorWidth', 'number', 0, 24);
      const arrowLabel = document.createElement('label');
      arrowLabel.className = 'slide-connector-arrow-setting';
      const arrowInput = document.createElement('input');
      arrowInput.type = 'checkbox';
      arrowInput.checked = selected.endArrow === true;
      arrowInput.addEventListener('change', () => updateSelectedSlideShape(selected.id, { endArrow: arrowInput.checked }));
      arrowLabel.append(arrowInput, document.createTextNode(t('slides.connectorArrow')));
      fields.append(arrowLabel);
    } else {
      addField('x', 'slides.shapeX', 'number', 0, 1280 - selected.width);
      addField('y', 'slides.shapeY', 'number', 0, 720 - selected.height);
      addField('width', 'slides.shapeWidth', 'number', 1, 1280 - selected.x);
      addField('height', 'slides.shapeHeight', 'number', 1, 720 - selected.y);
      addField('rotation', 'slides.shapeRotation', 'number', -180, 180);
      addField('fill', 'slides.shapeFill', 'color');
      addField('stroke', 'slides.shapeOutline', 'color');
    }
    panel.append(fields);
  } else {
    const hint = document.createElement('p');
    hint.textContent = t('slides.shapeSelectHint');
    panel.append(hint);
  }
  container.append(panel);
}

function updateSlideThumbnail(index, slide) {
  const button = slideWrap.querySelectorAll('.slide-thumbnail')[index];
  if (!button) return;
  const title = button.querySelector('.slide-thumbnail-preview-title');
  const body = button.querySelector('.slide-thumbnail-preview-body');
  if (title) title.textContent = slide.title || `Slide ${index + 1}`;
  if (body) body.textContent = slide.body || '';
  const preview = button.querySelector('.slide-thumbnail-preview');
  if (preview) preview.dataset.layout = slide.layout || slideService.DEFAULT_SLIDE_LAYOUT;
  button.setAttribute('aria-label', t('slides.selectSlide').replace('{number}', String(index + 1)).replace('{title}', slide.title || 'Untitled slide'));
}

function reorderSlide(fromIndex, toIndex) {
  const doc = activeDoc();
  try {
    doc.slides = slideService.moveSlide(doc.slides, fromIndex, toIndex);
    doc.current = toIndex;
    persist();
    renderSlides();
    renderToolbar();
  } catch (error) {
    setStatus(error.message || 'The slide could not be moved.');
  }
}

function setupTodoFontSelector() {
  const select = $('todo-font-family');
  if (!select) return;
  todoTypography.FONT_FAMILIES.forEach(family => {
    const option = document.createElement('option');
    option.value = family;
    option.textContent = todoTypography.fontFamilyLabel(family);
    select.append(option);
  });
  select.addEventListener('change', () => {
    const todoDocument = activeDoc();
    state.docs.todo = todoTypography.setTodoFontFamily(todoDocument, select.value);
    persist();
    renderTodoWorkspace();
    $('todo-status').textContent = select.value
      ? select.value + ' selected for the task workspace'
      : 'Theme font restored for the task workspace';
  });
}

function setApp(app){if((launchAppId && app !== launchAppId) || !(configs[app] || genericConfigs[app]) || !installedApp(app))return;if(state.app==='pages'&&app!=='pages')stopPagesReadAloud(false);state.fileBackstageOpen=false;pagesFileReturnFocus=null;state.app=app;state.view='workspace';state.ribbonTab='home';render();persist();}
document.querySelectorAll('.nav[data-app]').forEach(btn=>btn.addEventListener('click',()=>setApp(btn.dataset.app)));
document.addEventListener('click', event => {
  if (event.target.closest('.app-card-menu-wrap')) return;
  document.querySelectorAll('.app-card-menu').forEach(menu => { menu.hidden = true; menu.closest('.app-card-menu-wrap')?.querySelector('.app-card-menu-trigger')?.setAttribute('aria-expanded', 'false'); });
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  document.querySelectorAll('.app-card-menu').forEach(menu => { menu.hidden = true; menu.closest('.app-card-menu-wrap')?.querySelector('.app-card-menu-trigger')?.setAttribute('aria-expanded', 'false'); });
});
$('home-nav').addEventListener('click',()=>{if(launchAppId)return;state.view = 'home';render();});
$('app-centre-nav').addEventListener('click',()=>{if(launchAppId)return;state.view = 'manager';render();});
$('files-nav').addEventListener('click',()=>{if(launchAppId)return;state.view = 'files';render();});
$('files-open-button').addEventListener('click', openFile);
$('files-save-button').addEventListener('click', saveProject);
$('open-settings').addEventListener('click',()=>{if (launchAppId) return; state.view='manager';render();});
$('open-notifications').addEventListener('click',()=>{const panel=$('notification-panel');panel.hidden=!panel.hidden;$('open-notifications').setAttribute('aria-expanded',String(!panel.hidden));if(!panel.hidden)markNotificationsRead();});
$('clear-notifications').addEventListener('click',clearNotifications);
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!$('notification-panel').hidden){$('notification-panel').hidden=true;$('open-notifications').setAttribute('aria-expanded','false');}});
$('manage-languages').addEventListener('click',openLanguageManager);
$('display-language').addEventListener('change',event=>changeDisplayLanguage(event.target.value));
$('proofing-language').addEventListener('change',event=>changeProofingLanguage(event.target.value));
$('dictionary-search').addEventListener('input',renderAvailableDictionaryCatalogue);
$('proofing-dictionary').addEventListener('change',event=>{state.selectedDictionary=event.target.value;localStorage.setItem('brightdesk-selected-dictionary',state.selectedDictionary);renderToolbar();});
$('check-current-document').addEventListener('click',checkCurrentDocumentSpelling);
$('back-to-apps').addEventListener('click',()=>{state.view='manager';render();});
$('finish-app-setup').addEventListener('click',()=>{if(state.setupComplete){state.view='home';render();}else completeAppSetup();});
$('doc-title').addEventListener('change',()=>{activeDoc().title=$('doc-title').value;persist();});
editor.addEventListener('blur', () => { if (state.app === 'pages') rememberPagesEditorSelection(); });
editor.addEventListener('input', () => {
  if (state.app === 'pages') {
    activeDoc().html = serializePagesDocument();
    schedulePagesPagination();
    refreshPagesOutline();
    if (!$('pages-find-panel').hidden) refreshPagesFindStatus();
  } else activeDoc().html = editor.innerHTML;
  persist();
});
$('pages-outline-search').addEventListener('input', refreshPagesOutline);
document.addEventListener('keydown', event => {
  if (state.app !== 'pages') return;
  if (state.fileBackstageOpen && event.key === 'Escape') { event.preventDefault(); closePagesBackstage(); return; }
  if (event.altKey && event.key.toLowerCase() === 'f') { event.preventDefault(); openPagesBackstage(); return; }
  if (event.altKey) return;
  if (event.ctrlKey && event.key === 'F1') { event.preventDefault(); togglePagesRibbon(); return; }
  const modifier = event.ctrlKey || event.metaKey;
  if (!modifier) return;
  const key = event.key.toLowerCase();
  if (key === 'n') { event.preventDefault(); void executePagesFileAction('new'); return; }
  if (key === 'p') { event.preventDefault(); void executePagesFileAction('print'); return; }
  if (key === 's') { event.preventDefault(); executePagesQuickCommand('save'); return; }
  if (event.key === 'Enter' && (event.target === editor || editor.contains(event.target))) { event.preventDefault(); insertPagesPageBreak(); return; }
  if (key === 'h' && (!event.ctrlKey || event.metaKey)) return;
  if (!['f','h'].includes(key)) return;
  event.preventDefault(); openPagesFindPanel(key === 'h');
});
$('pages-find-toggle').addEventListener('click', () => {
  const panel = $('pages-find-panel'); panel.hidden = !panel.hidden;
  $('pages-find-toggle').setAttribute('aria-expanded', String(!panel.hidden));
  if (!panel.hidden) $('pages-find-query').focus();
});
$('pages-find-query').addEventListener('input', refreshPagesFindStatus);
$('pages-find-case').addEventListener('change', refreshPagesFindStatus);
$('pages-find-whole-word').addEventListener('change', refreshPagesFindStatus);
$('pages-find-next').addEventListener('click', findNextPagesMatch);
$('pages-replace-one').addEventListener('click', replaceCurrentPagesMatch);
$('pages-replace-all').addEventListener('click', replaceAllPagesMatches);
document.querySelectorAll('#pages-quick-access [data-pages-command]').forEach(button => {
  button.addEventListener('mousedown', event => {
    if (editor === document.activeElement || editor.contains(document.activeElement)) event.preventDefault();
  });
});
document.querySelector('#pages-quick-access [data-pages-command="save"]').addEventListener('click', () => executePagesQuickCommand('save'));
document.querySelector('#pages-quick-access [data-pages-command="undo"]').addEventListener('click', () => executePagesQuickCommand('undo'));
document.querySelector('#pages-quick-access [data-pages-command="redo"]').addEventListener('click', () => executePagesQuickCommand('redo'));
$('pages-file-button').addEventListener('click', openPagesBackstage);
$('pages-file-back').addEventListener('click', closePagesBackstage);
document.querySelectorAll('[data-pages-file-action]').forEach(button => button.addEventListener('click', () => { void executePagesFileAction(button.dataset.pagesFileAction); }));
$('pages-ribbon-toggle').addEventListener('click', togglePagesRibbon);
window.addEventListener('beforeunload', () => stopPagesReadAloud(false));
sheetWrap.addEventListener('copy', writeSelectedCellToClipboard);
sheetWrap.addEventListener('cut', cutSelectedSheetCell);
sheetWrap.addEventListener('paste', pasteIntoSelectedSheetCell);
document.addEventListener('keydown', event => {
  if (state.app !== 'sheets' || state.view !== 'workspace') return;
  const tabs = $('sheet-tabs'), target = event.target;
  if (!sheetWrap.contains(target) && !tabs?.contains(target)) return;
  const action = sheetNavigation.getWorksheetShortcutAction(event);
  if (!action) return;
  const doc = activeDoc(), worksheets = Array.isArray(doc.worksheets) ? doc.worksheets : [];
  if (!worksheets.length) return;
  const currentIndex = worksheets.findIndex(worksheet => worksheet.id === doc.activeWorksheetId);
  if (currentIndex < 0) return;
  if (action === 'add-sheet') {
    if (worksheets.length >= workbookModel.MAX_WORKSHEETS) return;
    event.preventDefault(); recordSheetHistory(); workbookModel.addWorksheet(doc); resetSheetSelection();
  } else {
    const nextIndex = action === 'previous-sheet' ? currentIndex - 1 : currentIndex + 1;
    if (nextIndex < 0 || nextIndex >= worksheets.length) return;
    event.preventDefault(); workbookModel.activateWorksheet(doc, worksheets[nextIndex].id); resetSheetSelection();
  }
  renderSheet(); renderToolbar(); persist();
});
$('sheet-name-box').addEventListener('keydown', event => {
  if (event.key !== 'Enter') return;
  event.preventDefault();
  const moved = jumpToSheetCell(event.currentTarget.value);
  if (!moved) event.currentTarget.select();
});
$('sheet-name-box').addEventListener('change', event => {
  if (document.activeElement === event.currentTarget) jumpToSheetCell(event.currentTarget.value);
});
$('formula-input').addEventListener('change', event => {
  setCell(state.selectedCell.row, state.selectedCell.col, event.currentTarget.value);
  refreshSheetAfterFilterableEdit();
});
$('sheet-zoom-out').addEventListener('click', () => changeSheetZoom(-10));
$('sheet-zoom-in').addEventListener('click', () => changeSheetZoom(10));
$('sheet-zoom-reset').addEventListener('click', () => { state.sheetZoom = 100; applySheetZoom(); updateSheetFormulaBar(); });
$('notes-notebook-select').addEventListener('change', event => selectNotesNotebook(event.currentTarget.value));
$('notes-add-notebook').addEventListener('click', createNotesNotebook);
$('notes-add-page').addEventListener('click', () => createNotesPage(null));
$('notes-add-subpage').addEventListener('click', () => { const page = activeNotesPage(); if (page) createNotesPage(page.id); });
$('notes-delete-page').addEventListener('click', deleteActiveNotesPage);
$('notes-page-title').addEventListener('change', renameActiveNotesPage);
$('notes-page-search').addEventListener('input', renderNotesPageTree);
$('notes-editor').addEventListener('input', () => {
  updateActiveNotesPageText($('notes-editor').value);
  persist();
  $('notes-save-status').textContent = 'Saved on this device';
});
setupTodoFontSelector();
$('todo-create-form').addEventListener('submit', createTodoTask);
$('todo-search').addEventListener('input', event => { state.todoQuery = event.target.value; renderTodoWorkspace(); });
document.querySelectorAll('[data-todo-view]').forEach(button => button.addEventListener('click', () => { state.todoView = button.dataset.todoView; renderTodoWorkspace(); }));
$('lists-new-list-form').addEventListener('submit', createBrightdeskList);
$('lists-record-form').addEventListener('submit', saveListRecord);
$('lists-add-record').addEventListener('click',()=>openListRecordForm());
$('lists-column-form').addEventListener('submit',addBrightdeskListColumn);
$('lists-search').addEventListener('input',event=>{listQuery=event.target.value;renderListsWorkspace();});
$('lists-status-filter').addEventListener('change',event=>{listStatusFilter=event.target.value;renderListsWorkspace();});
$('lists-sort-button').addEventListener('click',()=>{const list=currentList();if(!list)return;const sorted=window.BrightdeskListsService.sortItems(list.items,$('lists-sort-column').value,$('lists-sort-direction').value);list.items=sorted;saveLists();renderListsWorkspace();});
$('lists-rename').addEventListener('click',renameCurrentList);
$('lists-delete').addEventListener('click',deleteCurrentList);
$('lists-column-type').addEventListener('change',()=>{$('lists-column-options-wrap').hidden=$('lists-column-type').value!=='choice';});
$('export-button').addEventListener('click',exportCurrent);$('open-button').addEventListener('click',openFile);$('save-project').addEventListener('click',saveProject);
$('updates-button').addEventListener('click',async()=>{const msg=$('update-message');msg.hidden=false;msg.textContent=t('common.updateChecking');try{const r=await window.brightdesk.checkForUpdates();if(!r?.ok)msg.textContent=r?.message||'Update checks are not configured yet.';}catch(e){msg.textContent=`Update check failed: ${e.message}`;}});
window.brightdesk.onUpdateState?.(handleUpdateState);
loadLocal();
(async()=>{
  try {
    const version = await window.brightdesk.getVersion();
    if (version) { $('footer-version').textContent = `Brightdesk ${version}`; }
  } catch (error) { console.warn('The desktop version could not be read.', error); }
  try { await refreshLanguageData(); } catch(error) { console.error('Language packs could not be loaded.',error); }
  try { await refreshDictionaries(); } catch(error) { console.error('Spelling dictionaries could not be loaded.',error); }
  render();
})();
