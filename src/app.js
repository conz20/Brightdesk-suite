const $ = (id) => document.getElementById(id);
const t = (key) => window.BrightdeskI18n.t(key);
const defaults = {
  pages: { title: 'Untitled document', html: '', styleSet: 'brightdesk', watermark: 'none', pageColor: 'white', pageBorder: 'subtle', importWarnings: [] },
  sheets: { title: 'Untitled spreadsheet', cells: Array.from({ length: 20 }, () => Array(12).fill('')) },
  slides: { title: 'Untitled presentation', slides: [{ title: 'Your presentation title', body: 'Add a subtitle or a few words to introduce your idea.' }], current: 0 },
  notes: { title: 'Untitled note', text: '' },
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
  selectedCell: { row: 0, col: 0 }, update: null, notifications: [], ribbonTab: 'home', ribbonCollapsed: false, fileBackstageOpen: false, theme: 'light', showRuler: true,
  installedApps: [], hiddenProducts: [], setupComplete: false, firstRunSelection: new Set(installableCatalog.map(item => item.id)),
  slideTheme: 'lavender', focusMode: false, editorZoom: 100, sheetZoom: 100,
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
if (!pagePagination || !pagesStyleSets || !pagesReferences || !pagesReadAloud || !pagesTheme || !pagesRibbonControls || !pagesTextSearch || !commonJsonStorage) {
  throw new Error('A required local Brightdesk Pages workspace module was not loaded.');
}
let pagesFileReturnFocus = null;
let pagesReadAloudQueue = [];
let pagesReadAloudIndex = 0;
let pagesReadAloudVoice = null;
let pagesReadAloudRunId = 0;
let pagesFindMatchIndex = -1;
let pagesSavedEditorRange = null;

function clone(value) { return JSON.parse(JSON.stringify(value)); }
function activeDoc() { return state.docs[state.app]; }
function setStatus(message) { $('save-status').textContent = message; }
function persist() {
  try {
    if (launchAppId) localStorage.setItem(`brightdesk-doc-${launchAppId}-v1`, JSON.stringify(state.docs[launchAppId]));
    else localStorage.setItem('brightdesk-docs-v3', JSON.stringify(state.docs));
    setStatus('Saved on this device'); return true;
  }
  catch (error) { setStatus('Could not save locally'); console.error(error); return false; }
}
function loadLocal() {
  try {
    const stored = JSON.parse(localStorage.getItem('brightdesk-docs-v3') || localStorage.getItem('brightdesk-docs-v2') || 'null');
    if (stored && typeof stored === 'object') state.docs = { ...clone(defaults), ...stored };
    for (const id of Object.keys(defaults)) {
      try { const separate = JSON.parse(localStorage.getItem(`brightdesk-doc-${id}-v1`) || 'null'); if (separate && typeof separate === 'object') state.docs[id] = separate; } catch { /* Keep the last valid document data. */ }
    }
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
function cellNumeric(row, col) { return window.BrightdeskFormula.calculateCell(activeDoc().cells || [], row, col); }
function colIndex(label) { return window.BrightdeskFormula.columnIndex(label); }
const ribbonTabs = {
  pages: ['home', 'insert', 'design', 'layout', 'references', 'review', 'view'],
  sheets: ['home', 'insert', 'formulas', 'data', 'view'],
  slides: ['home', 'insert', 'design', 'slideShow', 'view'],
  notes: ['home', 'insert', 'view']
};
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
      const cell = group('cell');
      const ref = document.createElement('span'); ref.className = 'cell-ref'; ref.textContent = `${letter(state.selectedCell.col)}${state.selectedCell.row + 1}`; cell.append(ref);
      const formula = document.createElement('input'); formula.id = 'formula-input'; formula.className = 'formula-input'; formula.placeholder = label('enterValue'); formula.value = cellRaw(state.selectedCell.row, state.selectedCell.col);
      formula.addEventListener('change', () => { setCell(state.selectedCell.row, state.selectedCell.col, formula.value); refreshSheetValues(); }); cell.append(formula);
      const grid = group('cells'); addButton(grid, `+ ${label('row')}`, () => addSheetRow()); addButton(grid, `+ ${label('column')}`, () => addSheetColumn());
    } else if (tab === 'insert') {
      const insert = group('tools'); addButton(insert, label('newRow'), addSheetRow); addButton(insert, label('newColumn'), addSheetColumn);
    } else if (tab === 'formulas') {
      const fn = group('functions');
      ['SUM','AVERAGE','MIN','MAX','COUNT'].forEach(name => addButton(fn, name, () => insertColumnFormula(name), `Insert ${name} formula for the selected column`));
    } else if (tab === 'data') {
      const data = group('sort');
      addButton(data, label('sortAZ'), () => sortSheetColumn(false)); addButton(data, label('sortZA'), () => sortSheetColumn(true));
    } else {
      const view = group('zoom');
      addButton(view, label('zoomOut'), () => changeSheetZoom(-10)); addButton(view, `${state.sheetZoom}%`, () => { state.sheetZoom = 100; applySheetZoom(); }); addButton(view, label('zoomIn'), () => changeSheetZoom(10));
    }
  } else if (app === 'slides') {
    if (tab === 'home') {
      const slides = group('slides'); addButton(slides, label('newSlide'), addSlide); addButton(slides, label('duplicate'), duplicateSlide); addButton(slides, label('delete'), deleteSlide);
    } else if (tab === 'insert') {
      const insert = group('slideContent'); addButton(insert, label('titleSlide'), () => addSlideWithContent('Title', 'Add a subtitle')); addButton(insert, label('textSlide'), () => addSlideWithContent('New section', 'Add your points here'));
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
      addButton(note, label('clearNote'), () => { if (confirm('Clear this note?')) { $('notes-editor').value = ''; activeDoc().text = ''; persist(); } });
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
function addSheetRow() { const cells = activeDoc().cells; cells.push(Array(cells[0]?.length || 12).fill('')); renderSheet(); persist(); }
function addSheetColumn() { activeDoc().cells.forEach(row => row.push('')); renderSheet(); persist(); }
function insertColumnFormula(name) {
  const { row, col } = state.selectedCell; const column = letter(col);
  const start = row > 0 ? 1 : 2; const end = row > 0 ? row : Math.max(6, row + 6);
  const value = `=${name}(${column}${start}:${column}${end})`; setCell(row, col, value); renderSheet();
}
function sortSheetColumn(descending) {
  const col = state.selectedCell.col;
  activeDoc().cells.sort((a, b) => {
    const av = String(a[col] ?? '').toLocaleLowerCase(), bv = String(b[col] ?? '').toLocaleLowerCase();
    const an = Number(av), bn = Number(bv);
    const result = av !== '' && bv !== '' && Number.isFinite(an) && Number.isFinite(bn) ? an - bn : av.localeCompare(bv);
    return descending ? -result : result;
  }); renderSheet(); persist();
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
function insertNoteText(value) { const input = $('notes-editor'); const start = input.selectionStart, end = input.selectionEnd; input.setRangeText(value, start, end, 'end'); activeDoc().text = input.value; persist(); input.focus(); }
function addSlideWithContent(title, body) { activeDoc().slides.push({ title, body }); activeDoc().current = activeDoc().slides.length - 1; renderSlides(); renderToolbar(); persist(); }
function setSlideTheme(theme) { state.slideTheme = theme; renderSlides(); setStatus(`${theme[0].toUpperCase()}${theme.slice(1)} theme selected`); }
function setCell(row,col,value) { while (activeDoc().cells.length <= row) activeDoc().cells.push([]); while (activeDoc().cells[row].length <= col) activeDoc().cells[row].push(''); activeDoc().cells[row][col]=value; persist(); }
function refreshSheetValues() {
  sheetWrap.querySelectorAll('input.grid-cell').forEach(input => {
    if (document.activeElement === input) return;
    const row = Number(input.dataset.row), col = Number(input.dataset.col);
    input.value = String(cellNumeric(row, col));
  });
  const formula = $('formula-input');
  if (formula && document.activeElement !== formula) formula.value = cellRaw(state.selectedCell.row, state.selectedCell.col);
}
function renderSheet() {
  const rows = activeDoc().cells || (activeDoc().cells = clone(defaults.sheets.cells));
  const maxCols = Math.max(12, ...rows.map(r=>r.length));
  const table = document.createElement('table'); table.className='sheet';
  const thead = document.createElement('thead'), head = document.createElement('tr'); const corner=document.createElement('th'); corner.textContent=''; head.append(corner);
  for(let c=0;c<maxCols;c++){const th=document.createElement('th');th.textContent=letter(c);head.append(th);} thead.append(head); table.append(thead);
  const tbody=document.createElement('tbody');
  rows.forEach((row,r)=>{const tr=document.createElement('tr'),th=document.createElement('th');th.textContent=String(r+1);tr.append(th);
    for(let c=0;c<maxCols;c++){const td=document.createElement('td'),input=document.createElement('input');input.className='grid-cell';input.value=String(cellNumeric(r,c));input.dataset.row=r;input.dataset.col=c;input.setAttribute('aria-label',`${letter(c)}${r+1}`);input.lang=state.proofingLanguage;
      input.addEventListener('focus',()=>{state.selectedCell={row:r,col:c};renderToolbar();});
      input.addEventListener('change',()=>{setCell(r,c,input.value);refreshSheetValues();});
      input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();setCell(r,c,input.value);const next=sheetWrap.querySelector(`input[data-row="${r+1}"][data-col="${c}"]`);next?.focus();refreshSheetValues();}});td.append(input);tr.append(td);}
    tbody.append(tr);
  }); table.append(tbody); sheetWrap.innerHTML=''; sheetWrap.append(table);
}
function renderSlides() {
  const doc=activeDoc(); if(!Array.isArray(doc.slides)||!doc.slides.length)doc.slides=[{title:t('common.newSlide'),body:''}];
  doc.current=Math.min(Math.max(0,doc.current||0),doc.slides.length-1); const slide=doc.slides[doc.current];
  slideWrap.innerHTML='';
  const stage=document.createElement('div');stage.className=`slide-stage theme-${state.slideTheme}`;
  const title=document.createElement('textarea');title.className='slide-title';title.value=slide.title||'';title.setAttribute('aria-label','Slide title');title.lang=state.proofingLanguage;
  const body=document.createElement('textarea');body.className='slide-body';body.value=slide.body||'';body.setAttribute('aria-label','Slide text');body.lang=state.proofingLanguage;
  title.addEventListener('input',()=>{slide.title=title.value;persist();});body.addEventListener('input',()=>{slide.body=body.value;persist();});
  stage.append(title,body);
  const controls=document.createElement('div');controls.className='slide-controls';
  const prev=document.createElement('button');prev.textContent='← Previous';prev.disabled=doc.current===0;prev.onclick=()=>{doc.current--;renderSlides();renderToolbar();};
  const count=document.createElement('span');count.textContent=`Slide ${doc.current+1} of ${doc.slides.length}`;
  const next=document.createElement('button');next.textContent='Next →';next.disabled=doc.current===doc.slides.length-1;next.onclick=()=>{doc.current++;renderSlides();renderToolbar();};
  controls.append(prev,count,next);slideWrap.append(stage,controls);
}
function addSlide(){activeDoc().slides.push({title:`Slide ${activeDoc().slides.length+1}`,body:''});activeDoc().current=activeDoc().slides.length-1;renderSlides();renderToolbar();persist();}
function duplicateSlide(){const d=activeDoc(),copy=clone(d.slides[d.current]);d.slides.splice(d.current+1,0,copy);d.current++;renderSlides();renderToolbar();persist();}
function deleteSlide(){const d=activeDoc();if(d.slides.length===1){alert('A presentation needs at least one slide.');return;}d.slides.splice(d.current,1);d.current=Math.max(0,d.current-1);renderSlides();renderToolbar();persist();}
function presentSlides(){const d=activeDoc();let i=d.current;const overlay=document.createElement('div');overlay.className='presentation-overlay';const slide=document.createElement('div');slide.className='presentation-slide';const title=document.createElement('h1'),body=document.createElement('p'),footer=document.createElement('div');footer.className='presentation-footer';footer.textContent='Click or press an arrow key to move · Esc to exit';slide.append(title,body,footer);overlay.append(slide);document.body.append(overlay);
  const draw=()=>{title.textContent=d.slides[i].title;body.textContent=d.slides[i].body;};const key=(e)=>{if(e.key==='Escape'){overlay.remove();document.removeEventListener('keydown',key);}else if(e.key==='ArrowRight'){i=Math.min(d.slides.length-1,i+1);draw();}else if(e.key==='ArrowLeft'){i=Math.max(0,i-1);draw();}};overlay.addEventListener('click',()=>{i=Math.min(d.slides.length-1,i+1);draw();});document.addEventListener('keydown',key);draw();}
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
    $('todo-wrap').hidden = !isTodo; $('lists-wrap').hidden = !isLists; $('forms-wrap').hidden = !isForms; $('planner-wrap').hidden = !isPlanner; $('database-wrap').hidden = !isDatabase; $('workspace-app-wrap').hidden = !isWorkspace;
    $('open-button').hidden = isTodo || isLists || isForms || isPlanner || isDatabase || isWorkspace; $('save-project').hidden = isTodo || isLists || isForms || isPlanner || isDatabase || isWorkspace; $('export-button').hidden = isTodo || isLists || isForms || isPlanner || isDatabase || isWorkspace;
    document.querySelector('.document-bar').hidden = isTodo || isLists || isForms || isPlanner || isDatabase || isWorkspace; $('ribbon-tabs').hidden = isTodo || isLists || isForms || isPlanner || isDatabase || isWorkspace; $('toolbar').hidden = isTodo || isLists || isForms || isPlanner || isDatabase || isWorkspace;
    editor.hidden = !['pages'].includes(state.app); sheetWrap.hidden = state.app !== 'sheets'; slideWrap.hidden = state.app !== 'slides'; notesWrap.hidden = !['notes'].includes(state.app);
    editor.innerHTML = state.app === 'pages' ? safeHtml(doc.html) : '';
    if (state.app === 'pages') {
      applyPageLayout();
      applyPagesRibbonCollapsed();
      refreshPagesOutline();
      renderPagesFileDetails();
      renderPagesImportWarning();
    } else editor.removeAttribute('style');
    $('notes-editor').value = state.app === 'notes' ? (doc.text || '') : '';
    updateDocumentLanguage();
    if (state.app === 'sheets') renderSheet(); if (state.app === 'slides') renderSlides();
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
  return {kind:'notes',title,text:$('notes-editor').value||''};
}
async function exportCurrent(){try{const result=await window.brightdesk.exportFile(exportPayload());if(result?.canceled)return;setStatus('Exported successfully');}catch(error){alert(`Export failed: ${error.message}`);}}
async function exportPdf(){try{const result=await window.brightdesk.exportPdf({title:$('doc-title').value});if(!result?.canceled)setStatus('PDF exported');}catch(error){alert(`PDF export failed: ${error.message}`);}}
function importProject(data){
  if (launchAppId && data?.kind && data.kind !== launchAppId) throw new Error(`This Brightdesk ${appLabel(launchAppId)} installation opens ${appLabel(launchAppId)} files only.`);
  if(data?.docs && typeof data.docs === 'object'){
    state.docs={...clone(defaults),...data.docs};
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
  if(kind==='notes')state.docs.notes={title:data.title||'Imported note',text:data.text||''};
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

function setApp(app){if((launchAppId && app !== launchAppId) || !(configs[app] || genericConfigs[app]) || !installedApp(app))return;if(state.app==='pages'&&app!=='pages')stopPagesReadAloud(false);state.fileBackstageOpen=false;pagesFileReturnFocus=null;state.app=app;state.view='workspace';state.ribbonTab='home';render();persist();}

document.querySelectorAll('.nav[data-app]').forEach(btn=>btn.addEventListener('click',()=>setApp(btn.dataset.app)));
$('manage-apps').addEventListener('click',()=>{if (launchAppId) return; state.view='manager';render();});
$('manage-languages').addEventListener('click',openLanguageManager);
$('display-language').addEventListener('change',event=>changeDisplayLanguage(event.target.value));
$('proofing-language').addEventListener('change',event=>changeProofingLanguage(event.target.value));
$('dictionary-search').addEventListener('input',renderAvailableDictionaryCatalogue);
$('proofing-dictionary').addEventListener('change',event=>{state.selectedDictionary=event.target.value;localStorage.setItem('brightdesk-selected-dictionary',state.selectedDictionary);renderToolbar();});
$('check-current-document').addEventListener('click',checkCurrentDocumentSpelling);
$('back-to-apps').addEventListener('click',()=>{state.view=state.setupComplete?'workspace':'manager';render();});
$('finish-app-setup').addEventListener('click',()=>{if(state.setupComplete){state.view='workspace';render();}else completeAppSetup();});
$('doc-title').addEventListener('change',()=>{activeDoc().title=$('doc-title').value;persist();});
editor.addEventListener('blur', () => rememberPagesEditorSelection());
editor.addEventListener('input',()=>{if(state.app==='pages'){activeDoc().html=serializePagesDocument();schedulePagesPagination();}else{activeDoc().html=editor.innerHTML;}persist();refreshPagesOutline();if(!$('pages-find-panel').hidden)refreshPagesFindStatus();});
$('pages-outline-search').addEventListener('input', refreshPagesOutline);
document.addEventListener('keydown', event => {
  if (state.app !== 'pages') return;
  if (state.fileBackstageOpen && event.key === 'Escape') {
    event.preventDefault();
    closePagesBackstage();
    return;
  }
  if (event.altKey && event.key.toLowerCase() === 'f') {
    event.preventDefault();
    openPagesBackstage();
    return;
  }
  if (event.altKey) return;
  if (event.ctrlKey && event.key === 'F1') {
    event.preventDefault();
    togglePagesRibbon();
    return;
  }
  const modifier = event.ctrlKey || event.metaKey;
  if (!modifier) return;
  if (event.key.toLowerCase() === 'n') {
    event.preventDefault();
    void executePagesFileAction('new');
    return;
  }
  if (event.key.toLowerCase() === 'p') {
    event.preventDefault();
    void executePagesFileAction('print');
    return;
  }
  if (event.key.toLowerCase() === 's') {
    event.preventDefault();
    executePagesQuickCommand('save');
    return;
  }
  if (event.key === 'Enter' && (event.target === editor || editor.contains(event.target))) {
    event.preventDefault();
    insertPagesPageBreak();
    return;
  }
  if (!['f','h'].includes(event.key.toLowerCase())) return;
  if (event.key.toLowerCase() === 'h' && (!event.ctrlKey || event.metaKey)) return;
  event.preventDefault();
  openPagesFindPanel(event.key.toLowerCase() === 'h');
});
$('pages-find-toggle').addEventListener('click', () => {
  const panel = $('pages-find-panel');
  panel.hidden = !panel.hidden;
  $('pages-find-toggle').setAttribute('aria-expanded', String(!panel.hidden));
  if (!panel.hidden) $('pages-find-query').focus();
});
$('pages-find-query').addEventListener('input', refreshPagesFindStatus);
$('pages-find-case').addEventListener('change', refreshPagesFindStatus);
$('pages-find-whole-word').addEventListener('change', refreshPagesFindStatus);
$('pages-find-next').addEventListener('click', findNextPagesMatch);
$('pages-replace-one').addEventListener('click', replaceCurrentPagesMatch);
$('pages-replace-all').addEventListener('click', replaceAllPagesMatches);
$('recovery-open').addEventListener('click',async()=>{
  if(!recoveryCandidate)return;
  stopPagesReadAloud(false);
  try{
    const record=await window.brightdesk.readRecovery(recoveryCandidate.id);
    if(!record||record.productId!=='pages')throw new Error('This recovery copy is no longer available.');
    state.docs.pages={
      title:record.title,html:safeHtml(record.html),
      pageSettings:pageLayout.normalizePageLayout(record.pageSettings||{}),
      styleSet:pagesStyleSets.normalizeStyleSet(record.styleSet),
      watermark:pagesStyleSets.normalizeWatermark(record.watermark),
      pageColor:pagesStyleSets.normalizePageColor(record.pageColor),
      pageBorder:pagesStyleSets.normalizePageBorder(record.pageBorder),
      importWarnings:normalisePagesImportWarnings(record.importWarnings),
      ...(record.docxSourceId && record.docxSourceFingerprint ? {
        docxSourceId:record.docxSourceId,
        docxSourceFingerprint:record.docxSourceFingerprint,
        ...(record.docxSourceLayoutFingerprint ? { docxSourceLayoutFingerprint:record.docxSourceLayoutFingerprint } : {})
      } : {})
    };
    pageRecoveryHasSnapshot=true;
    state.app='pages';state.view='workspace';state.ribbonTab='home';state.focusMode=false;
    recoveryDismissed=true;persist();render();
    setStatus('Recovered copy opened. Save or export it as a new document.');
  }catch(error){alert(`Could not recover this document: ${error.message}`);await refreshRecoveryCandidate();}
});
$('recovery-discard').addEventListener('click',async()=>{
  if(!recoveryCandidate)return;
  if(!confirm('Discard this recovery copy? This does not delete any original document file.'))return;
  try{
    await window.brightdesk.deleteRecovery(recoveryCandidate.id);
    recoveryCandidate=null;pageRecoveryHasSnapshot=false;pageRecoveryDirty=false;recoveryDismissed=true;renderRecoveryBanner();
    markPageRecoveryDirty();
    setStatus('Recovery copy discarded');
  }catch(error){alert(`Could not discard this recovery copy: ${error.message}`);}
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
$('notes-editor').addEventListener('input',()=>{activeDoc().text=$('notes-editor').value;persist();});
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
document.querySelectorAll('[data-pages-file-action]').forEach(button => {
  button.addEventListener('click', () => { void executePagesFileAction(button.dataset.pagesFileAction); });
});
$('pages-ribbon-toggle').addEventListener('click', togglePagesRibbon);
$('export-button').addEventListener('click',exportCurrent);$('open-button').addEventListener('click',openFile);$('save-project').addEventListener('click',saveProject);