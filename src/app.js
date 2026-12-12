const $ = (id) => document.getElementById(id);
const t = (key) => window.BrightdeskI18n.t(key);
const defaults = {
  pages: { title: 'Untitled document', html: '' },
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
const { filterAppCatalogue, sortAppCatalogue, getAppManagerVersionLabels, getAppManagerViewState } = window.BrightdeskAppManagerFilter;
const { getProductOperationInstallConfirmation } = window.BrightdeskProductOperationInstallConfirmation;
const installableCatalog = catalog.filter(item => item.availability === 'available');
const state = {
  app: launchAppId || 'pages', view: 'workspace', docs: structuredClone(defaults),
  todoView: 'my-day', todoQuery: '',
  selectedCell: { row: 0, col: 0 }, update: null, notifications: [], ribbonTab: 'home',
  installedApps: [], hiddenProducts: [], setupComplete: false, firstRunSelection: new Set(installableCatalog.map(item => item.id)),
  managerQuery: '', managerFilter: 'all', managerSort: 'default', managerView: 'grid',
  slideTheme: 'lavender', focusMode: false, editorZoom: 100, sheetZoom: 100,
  languageCatalog: [], installedLanguagePacks: [], spellCheckerLanguages: [], usesNativeMacSpellChecker: false,
  displayLanguage: 'en-AU', proofingLanguage: 'en-AU',
  installedDictionaries: [], dictionaryCatalogue: [], selectedDictionary: localStorage.getItem('brightdesk-selected-dictionary') || '',
  releaseCatalogue: null, downloadedInstallers: new Set(), osInstalledProducts: Object.create(null),
  productOperationJobs: [], openedInstallerJobIds: new Set()
};
const editor = $('editor'), sheetWrap = $('sheet-wrap'), slideWrap = $('slide-wrap'), notesWrap = $('notes-wrap');
const pageLayout = window.BrightdeskPageLayout;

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


function safeHtml(html) {
  const parsed = new DOMParser().parseFromString(String(html || ''), 'text/html');
  const allowed = new Set(['P','DIV','H1','H2','H3','STRONG','B','EM','I','U','UL','OL','LI','BLOCKQUOTE','BR','SPAN','TABLE','THEAD','TBODY','TFOOT','TR','TD','TH','HR']);
  const walk = (node) => {
    [...node.childNodes].forEach(child => {
      if (child.nodeType === Node.ELEMENT_NODE) {
        if (!allowed.has(child.tagName)) { child.replaceWith(document.createTextNode(child.textContent || '')); return; }
        [...child.attributes].forEach(attr => {
          const isCell = child.tagName === 'TD' || child.tagName === 'TH';
          const isSpan = isCell && (attr.name === 'colspan' || attr.name === 'rowspan') && /^[1-9]\d{0,2}$/.test(attr.value) && Number(attr.value) <= 100;
          if (!isSpan) child.removeAttribute(attr.name);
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
  pages: ['home', 'insert', 'layout', 'review', 'view'],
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
  (ribbonTabs[state.app] || ['home']).forEach(tabKey => {
    const tab = t(`ribbon.${tabKey}`);
    const button = document.createElement('button'); button.className = 'ribbon-tab'; button.textContent = tab;
    button.setAttribute('role', 'tab'); button.setAttribute('aria-selected', String(state.ribbonTab === tabKey));
    button.classList.toggle('active', state.ribbonTab === tabKey);
    button.addEventListener('click', () => { state.ribbonTab = tabKey; renderToolbar(); }); tabs.append(button);
  });
}
function renderToolbar() {
  const toolbar = $('toolbar'); toolbar.innerHTML = ''; renderRibbonTabs();
  const label = (key) => t(`common.${key}`);
  const group = (key) => ribbonGroup(toolbar, label(key));
  const addButton = (container, label, action, title = label) => {
    const button = document.createElement('button'); button.className = 'tool'; button.textContent = label; button.title = title;
    button.addEventListener('click', action); container.append(button); return button;
  };
  const app = state.app, tab = state.ribbonTab;
  if (app === 'pages') {
    if (tab === 'home') {
      const font = group('text');
      [[label('bold'),'bold'],[label('italic'),'italic'],[label('underline'),'underline'],[label('heading1'),'heading'],[label('heading2'),'subheading']].forEach(([label, cmd]) => addButton(font, label, () => {
        editor.focus(); if (cmd === 'heading') document.execCommand('formatBlock', false, 'H1'); else if (cmd === 'subheading') document.execCommand('formatBlock', false, 'H2'); else document.execCommand(cmd); persist();
      }, label));
      const para = group('paragraph');
      addButton(para, label('bullets'), () => { editor.focus(); document.execCommand('insertUnorderedList'); persist(); });
      addButton(para, label('numbering'), () => { editor.focus(); document.execCommand('insertOrderedList'); persist(); });
      addButton(para, label('quote'), () => { editor.focus(); document.execCommand('formatBlock', false, 'BLOCKQUOTE'); persist(); });
      const edit = group('editing');
      addButton(edit, label('undo'), () => { editor.focus(); document.execCommand('undo'); persist(); });
      addButton(edit, label('redo'), () => { editor.focus(); document.execCommand('redo'); persist(); });
      addButton(group('export'), label('pdf'), exportPdf, 'Export as PDF');
    } else if (tab === 'insert') {
      const insert = group('tools');
      addButton(insert, label('table'), () => { editor.focus(); document.execCommand('insertHTML', false, '<table><tbody><tr><td> </td><td> </td></tr><tr><td> </td><td> </td></tr></tbody></table><p></p>'); persist(); });
      addButton(insert, label('horizontalLine'), () => { editor.focus(); document.execCommand('insertHorizontalRule'); persist(); });
      addButton(insert, label('date'), () => { editor.focus(); document.execCommand('insertText', false, new Date().toLocaleDateString()); persist(); });
    } else if (tab === 'layout') {
      const layout = group('paragraph');
      [[label('alignLeft'),'justifyLeft'],[label('centre'),'justifyCenter'],[label('alignRight'),'justifyRight'],[label('justify'),'justifyFull']].forEach(([label, command]) => addButton(layout, label, () => { editor.focus(); document.execCommand(command); persist(); }));
      const page = group('Page setup');
      const addPageSelect = (caption, key, options) => {
        const wrap = document.createElement('label'); wrap.className = 'page-setting'; wrap.textContent = caption;
        const select = document.createElement('select'); select.className = 'page-setting-select'; select.setAttribute('aria-label', caption);
        options.forEach(([value, text]) => { const option = document.createElement('option'); option.value = value; option.textContent = text; select.append(option); });
        const current = pageLayout.normalizePageLayout(activeDoc().pageSettings || {}); select.value = current[key];
        select.addEventListener('change', () => { const next = pageLayout.normalizePageLayout({ ...activeDoc().pageSettings, [key]: select.value }); activeDoc().pageSettings = next; applyPageLayout(); persist(); });
        wrap.append(select); page.append(wrap);
      };
      addPageSelect('Paper', 'size', [['A4','A4'],['Letter','US Letter'],['Legal','US Legal']]);
      addPageSelect('Orientation', 'orientation', [['portrait','Portrait'],['landscape','Landscape']]);
      addPageSelect('Margins', 'margin', [['normal','Normal'],['narrow','Narrow'],['moderate','Moderate'],['wide','Wide']]);
    } else if (tab === 'review') {
      const review = group('proofing');
      addButton(review, label('wordCount'), () => { const count = (editor.innerText.trim().match(/\S+/g) || []).length; setStatus(`${count} ${t('common.words')}`); });
      addButton(review, label('spellCheck'), () => { editor.spellcheck = !editor.spellcheck; setStatus(`Spell check ${editor.spellcheck ? 'on' : 'off'}`); });
    } else {
      const view = group('zoom');
      addButton(view, label('zoomOut'), () => changeEditorZoom(-10)); addButton(view, '100%', () => { state.editorZoom = 100; applyEditorZoom(); }); addButton(view, label('zoomIn'), () => changeEditorZoom(10));
      addButton(view, label('focusMode'), () => { state.focusMode = !state.focusMode; $('workspace').classList.toggle('focus-mode', state.focusMode);
    $('workspace').classList.toggle('todo-mode', isTodo); });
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
  const settings = pageLayout.normalizePageLayout(activeDoc().pageSettings || {});
  activeDoc().pageSettings = settings;
  Object.assign(editor.style, pageLayout.getPageStyle(settings));
  editor.style.maxWidth = 'calc(100% - 40px)';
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

function compareStableVersions(left, right) {
  const parse = value => {
    if (typeof value !== 'string') return null;
    const parts = value.split('.');
    if (parts.length !== 3) return null;
    const numbers = [];
    for (const part of parts) {
      if (part.length === 0 || (part.length > 1 && part[0] === '0')) return null;
      for (const character of part) {
        if (character < '0' || character > '9') return null;
      }
      const number = Number(part);
      if (!Number.isSafeInteger(number)) return null;
      numbers.push(number);
    }
    return numbers;
  };
  const a = parse(left);
  const b = parse(right);
  if (!a || !b) return null;
  for (let index = 0; index < 3; index += 1) {
    if (a[index] > b[index]) return 1;
    if (a[index] < b[index]) return -1;
  }
  return 0;
}
function hasSignedProductUpdate(applicationId) {
  const installation = state.osInstalledProducts[applicationId];
  const latest = state.releaseCatalogue?.accepted === true
    ? state.releaseCatalogue.releaseVersion
    : null;
  if (installation?.installed !== true
    || installation.source === 'linux-appimage-desktop-entry'
    || !installation.version) return false;
  return compareStableVersions(latest, installation.version) === 1;
}

function supportsVerifiedInstallerDownload() {
  const platform = window.brightdesk.platform;
  const architecture = window.brightdesk.architecture;
  return (platform === 'win32' && architecture === 'x64')
    || (platform === 'darwin' && ['x64', 'arm64'].includes(architecture))
    || (platform === 'linux' && architecture === 'x64');
}

async function refreshInstalledProductStates({ rerender = true } = {}) {
  const installations = await window.brightdesk.listInstalledProducts?.();
  if (!Array.isArray(installations)) {
    throw new Error('The operating-system installation status could not be read.');
  }
  state.osInstalledProducts = Object.fromEntries(
    installations.map(item => [item.applicationId, item])
  );
  if (rerender && state.view === 'manager') renderAppManager();
  return installations;
}

function productOperationLabel(job) {
  const item = catalog.find(product => product.id === job.productId);
  const productName = item?.name || ('Brightdesk ' + job.productId);
  const action = job.operation === 'update' ? 'Update' : job.operation === 'uninstall' ? 'Uninstall' : job.operation === 'repair' ? 'Repair' : 'Install';
  return productName + ' · ' + action;
}

function renderProductOperationQueue() {
  const panel = $('product-operation-panel');
  const host = $('product-operation-list');
  if (!panel || !host) return;

  const jobs = Array.isArray(state.productOperationJobs)
    ? state.productOperationJobs.slice(-50).reverse()
    : [];
  panel.hidden = state.view !== 'manager' || jobs.length === 0;
  host.replaceChildren();

  jobs.forEach(job => {
    const row = document.createElement('article');
    row.className = 'product-operation-row';
    row.dataset.operationId = job.id;

    const heading = document.createElement('div');
    heading.className = 'product-operation-heading';
    const title = document.createElement('b');
    title.textContent = productOperationLabel(job);
    const installation = state.osInstalledProducts[job.productId];
    const installationConfirmation = getProductOperationInstallConfirmation(job, installation);
    const installerWasOpened = state.openedInstallerJobIds.has(job.id);
    const item = catalog.find(product => product.id === job.productId);
    const productName = item?.name || ('Brightdesk ' + job.productId);
    const stateLabel = document.createElement('span');
    stateLabel.className = 'product-operation-state state-' + job.state;
    if (job.state === 'completed' && job.result?.packageRemoved === true) {
      stateLabel.textContent = job.result.anotherInstallationRemains === true
        ? 'DEB package removed · another install remains'
        : (job.result.installationStatusUnconfirmed === true
          ? 'DEB package removed · other copies unconfirmed'
          : 'DEB package removed');
    } else if (job.state === 'completed' && job.result?.registeredPathRemoved === true) {
      stateLabel.textContent = job.result.desktopEntryCleanupPending === true
        ? 'AppImage removed · hidden menu cleanup pending'
        : job.result.anotherInstallationRemains === true
          ? 'Registered application removed · another install remains'
          : (job.result.installationStatusUnconfirmed === true
            ? 'Registered application removed · other copies unconfirmed'
            : 'Registered application removed');
    } else if (job.state === 'completed' && job.result?.uninstalled === true) {
      stateLabel.textContent = 'Uninstalled';
    } else if (job.state === 'completed' && job.result?.verified === true) {
      if (installationConfirmation === 'confirmed') {
        stateLabel.textContent = job.result.format === 'appimage'
          && installation?.source === 'linux-appimage-desktop-entry'
          ? 'Portable AppImage confirmed'
          : 'Installation confirmed';
      } else if (installationConfirmation === 'different-installation-type') {
        stateLabel.textContent = 'Different installation type';
      } else if (installationConfirmation === 'different-version') {
        stateLabel.textContent = 'Different version detected';
      } else if (installationConfirmation === 'installed-version-unknown') {
        stateLabel.textContent = 'Installed · version unknown';
      } else if (installerWasOpened && job.result.format === 'appimage') {
        stateLabel.textContent = 'AppImage registration not confirmed';
      } else if (installerWasOpened && installationConfirmation === 'not-installed') {
        stateLabel.textContent = 'Not detected yet';
      } else if (installerWasOpened) {
        stateLabel.textContent = 'Check installation status';
      } else {
        stateLabel.textContent = 'Verified · ready to open';
      }
    } else {
      stateLabel.textContent = job.state === 'queued' ? 'Queued'
        : job.state === 'running' ? 'In progress'
          : job.state === 'failed' ? 'Failed'
            : job.state === 'cancelled' ? 'Cancelled'
              : job.state;
    }
    heading.append(title, stateLabel);

    const detail = document.createElement('p');
    detail.className = 'product-operation-detail';
    if (job.state === 'completed' && job.result?.packageRemoved === true) {
      detail.textContent = job.result.anotherInstallationRemains === true
        ? 'The registered DEB package was removed. Another Brightdesk installation remains registered. Documents and personal files were not selected for removal.'
        : (job.result.installationStatusUnconfirmed === true
          ? 'The registered DEB package was removed. Brightdesk could not rule out a separate portable or non-standard copy. Documents and personal files were not selected for removal.'
          : 'The registered DEB package was removed. No other registered installation remains. Documents and personal files were not selected for removal.');
    } else if (job.state === 'completed' && job.result?.registeredPathRemoved === true) {
      const removedTarget = job.result.action === 'move-macos-app-bundle-to-trash'
        ? 'The registered macOS Brightdesk app bundle was moved to Trash.'
        : job.result.action === 'run-windows-uninstaller'
          ? 'The registered Windows Brightdesk application executable was removed by its NSIS uninstaller.'
          : 'The registered AppImage and its desktop entry were removed.';
      detail.textContent = job.result.desktopEntryCleanupPending === true
        ? 'The AppImage was moved to Trash. A hidden, inactive temporary desktop entry could not be cleaned up; Brightdesk did not restore a menu entry pointing to the removed image. Documents and personal files remain untouched.'
        : job.result.anotherInstallationRemains === true
          ? removedTarget + ' Another Brightdesk installation remains registered. Documents and personal files remain untouched.'
          : (job.result.installationStatusUnconfirmed === true
            ? removedTarget + ' Brightdesk could not rule out another unregistered copy. Documents and personal files remain untouched.'
            : removedTarget + ' No other registered installation remains. Documents and personal files remain untouched.');
    } else if (job.state === 'completed' && job.result?.uninstalled === true) {
      detail.textContent = 'The standalone Brightdesk application was removed from the operating system. Brightdesk did not remove your documents or personal files.';
    } else if (job.state === 'completed' && job.result?.verified === true) {
      if (installationConfirmation === 'confirmed') {
        detail.textContent = job.result.format === 'appimage'
          && installation?.source === 'linux-appimage-desktop-entry'
          ? 'Brightdesk confirmed that the registered portable AppImage matches the signed package version.'
          : 'The operating system reports Brightdesk ' + productName + ' v' + job.result.version + '. Its version matches this signed package.';
      } else if (installationConfirmation === 'different-installation-type') {
        detail.textContent = job.result.format === 'appimage'
          ? 'A DEB installation is present, but it does not register this portable AppImage. The AppImage remains a separate file that can be run without installation.'
          : 'The operating system reports a Brightdesk installation from a different package type. It does not confirm this signed ' + String(job.result.format || 'installer').toUpperCase() + ' package.';
      } else if (installationConfirmation === 'different-version') {
        detail.textContent = 'An operating-system installation exists, but its recorded version does not match this signed package. Brightdesk has not marked this package as installed.';
      } else if (installationConfirmation === 'installed-version-unknown') {
        detail.textContent = 'An operating-system installation exists, but its version could not be read. Brightdesk cannot confirm that this package was installed.';
      } else if (installerWasOpened && job.result.format === 'appimage') {
        detail.textContent = 'Running an AppImage does not install or register a desktop application. Brightdesk can confirm it only when a desktop entry points to the signed portable file.';
      } else if (installerWasOpened && installationConfirmation === 'not-installed') {
        detail.textContent = 'No matching installation record has appeared yet. Finish the operating-system installer, then check again.';
      } else if (installerWasOpened) {
        detail.textContent = 'Brightdesk could not confirm an operating-system installation. Some portable or unregistered copies may not appear in its records.';
      } else {
        detail.textContent = job.result.filename + ' was checked against the signed release. Minimum requirement: ' + job.result.minimumOsVersion + '. Opening it is a separate, customer-approved step; installation is not yet confirmed.';
      }
    } else {
      detail.textContent = job.error || job.detail || 'Waiting';
    }

    row.append(heading, detail);

    if (job.state === 'queued' || job.state === 'running') {
      const progressWrap = document.createElement('div');
      progressWrap.className = 'product-operation-progress';
      const progress = document.createElement('progress');
      progress.max = 100;
      progress.value = Math.max(0, Math.min(100, Number(job.progress) || 0));
      progress.setAttribute('aria-label', productOperationLabel(job) + ' progress');
      const percent = document.createElement('span');
      percent.textContent = progress.value + '%';
      progressWrap.append(progress, percent);
      row.append(progressWrap);
    }

    const actions = document.createElement('div');
    actions.className = 'product-operation-actions';

    if ((job.state === 'queued' || (job.state === 'running' && job.operation !== 'uninstall')) && job.cancellable !== false) {
      const cancel = document.createElement('button');
      cancel.type = 'button';
      cancel.className = 'secondary small-action';
      cancel.textContent = 'Cancel';
      cancel.addEventListener('click', async () => {
        cancel.disabled = true;
        try {
          await window.brightdesk.cancelProductOperation(job.id);
          state.productOperationJobs = await window.brightdesk.listProductOperations();
          renderProductOperationQueue();
        } catch (error) {
          cancel.disabled = false;
          const status = $('release-catalogue-status');
          if (status) {
            status.hidden = false;
            status.textContent = error.message || 'The queued operation could not be cancelled.';
          }
        }
      });
      actions.append(cancel);
    } else if (job.state === 'failed' || job.state === 'cancelled') {
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'secondary small-action';
      retry.textContent = 'Retry';
      retry.addEventListener('click', async () => {
        retry.disabled = true;
        try {
          await window.brightdesk.retryProductOperation(job.id);
          state.productOperationJobs = await window.brightdesk.listProductOperations();
          renderProductOperationQueue();
        } catch (error) {
          retry.disabled = false;
          const status = $('release-catalogue-status');
          if (status) {
            status.hidden = false;
            status.textContent = error.message || 'The operation could not be retried.';
          }
        }
      });
      actions.append(retry);
    } else if (job.state === 'completed'
      && job.result?.verified === true
      && installationConfirmation !== 'confirmed'
      && installerWasOpened) {
      const check = document.createElement('button');
      check.type = 'button';
      check.className = 'secondary small-action';
      check.textContent = job.result.format === 'appimage'
        ? 'Check AppImage registration'
        : 'Check installation';
      check.addEventListener('click', async () => {
        check.disabled = true;
        const status = $('release-catalogue-status');
        if (status) {
          status.hidden = false;
          status.textContent = 'Checking the operating-system installation record for Brightdesk ' + productName + '…';
        }
        try {
          await refreshInstalledProductStates({ rerender: false });
          const latestInstallation = state.osInstalledProducts[job.productId];
          const latestConfirmation = getProductOperationInstallConfirmation(job, latestInstallation);
          renderAppManager();
          if (!status) return;
          if (latestConfirmation === 'confirmed') {
            status.textContent = 'Installation confirmed. Brightdesk ' + productName + ' v' + job.result.version + ' matches the signed package.';
          } else if (latestConfirmation === 'different-installation-type') {
            status.textContent = job.result.format === 'appimage'
              ? 'A DEB installation exists, but it does not register this portable AppImage. Running the AppImage does not install it.'
              : 'The operating system reports a different Brightdesk package type. It does not confirm this signed ' + String(job.result.format || 'installer').toUpperCase() + ' package.';
          } else if (latestConfirmation === 'different-version') {
            status.textContent = 'An installation was detected, but its recorded version does not match this signed package. No completion claim was made.';
          } else if (latestConfirmation === 'installed-version-unknown') {
            status.textContent = 'An installation was detected, but the operating system did not provide its version. Brightdesk cannot match it to this package.';
          } else if (latestConfirmation === 'not-installed') {
            status.textContent = 'The operating system has not reported this product as installed yet. Finish the installer, then check again.';
          } else if (latestConfirmation === 'package-version-unknown') {
            status.textContent = 'The signed package version could not be compared. Brightdesk has not confirmed installation.';
          } else if (job.result.format === 'appimage') {
            status.textContent = 'No matching AppImage desktop registration was found. The portable file can still be run from its saved location; no installation claim was made.';
          } else {
            status.textContent = 'Installation status is still unknown. Portable or unregistered copies may not appear in operating-system records.';
          }
        } catch (error) {
          check.disabled = false;
          if (status) {
            status.hidden = false;
            status.textContent = error.message || 'The operating-system installation status could not be refreshed.';
          }
        }
      });
      actions.append(check);
    } else if (job.state === 'completed'
      && job.result?.verified === true
      && installationConfirmation !== 'confirmed'
      && !installerWasOpened) {
      const open = document.createElement('button');
      open.type = 'button';
      open.className = 'primary small-action';
      open.textContent = job.result.format === 'appimage' ? 'Run AppImage' : 'Open installer';
      open.addEventListener('click', async () => {
        open.disabled = true;
        const status = $('release-catalogue-status');
        if (status) {
          status.hidden = false;
          status.textContent = 'Rechecking the saved package before asking your permission to open it…';
        }
        try {
          const result = await window.brightdesk.openProductInstaller(job.productId, job.result.format);
          if (!result?.ok || result.verified !== true) {
            throw new Error('The saved package could not be verified before opening.');
          }
          if (result.cancelled) {
            open.disabled = false;
            if (status) status.textContent = 'The verified package remains saved. You chose not to open it.';
          } else if (result.opened) {
            state.openedInstallerJobIds.add(job.id);
            if (status) {
              status.textContent = result.format === 'appimage'
                ? 'The verified portable AppImage was launched. It is not a DEB installation.'
                : 'The verified installer was opened. Complete its steps in your operating system, then refresh installed status. Brightdesk has not confirmed installation.';
            }
            renderProductOperationQueue();
          } else {
            throw new Error('The package did not open.');
          }
        } catch (error) {
          open.disabled = false;
          if (status) {
            status.hidden = false;
            status.textContent = error.message || 'The verified installer could not be opened.';
          }
        }
      });
      actions.append(open);
    }

    if (actions.childElementCount > 0) row.append(actions);
    host.append(row);
  });
}

async function prepareAllSignedUpdates() {
  const updates = catalog.filter(item => hasSignedProductUpdate(item.id));
  const busy = new Set(state.productOperationJobs
    .filter(job => job.state === 'queued' || job.state === 'running')
    .map(job => job.productId));
  const planned = updates.filter(item => !busy.has(item.id));
  const status = $('release-catalogue-status');

  if (planned.length === 0) {
    if (status) {
      status.hidden = false;
      status.textContent = updates.length === 0
        ? 'There are no confirmed signed product updates for this device.'
        : 'All available product updates are already in the operation queue.';
    }
    return;
  }

  const platformFormat = {
    win32: { platform: 'windows-x64', format: 'nsis', label: 'Windows NSIS EXE' },
    darwin: { platform: 'macos-universal', format: 'pkg', label: 'macOS universal PKG' },
    linux: { platform: 'linux-x64', format: 'deb', label: 'Linux DEB' }
  }[window.brightdesk.platform];
  if (!platformFormat) {
    if (status) {
      status.hidden = false;
      status.textContent = 'Prepare All Updates is not available for this operating system.';
    }
    return;
  }

  const reviewLines = [];
  for (const item of planned) {
    const signedProduct = state.releaseCatalogue?.products?.find(record => record.applicationId === item.id);
    const signedArtifact = signedProduct?.artifacts?.find(artifact =>
      artifact.platform === platformFormat.platform && artifact.format === platformFormat.format
    );
    const installedVersion = state.osInstalledProducts[item.id]?.version;
    if (!signedProduct?.version || !signedArtifact?.minimumOsVersion || !installedVersion) {
      if (status) {
        status.hidden = false;
        status.textContent = 'Brightdesk cannot prepare the complete signed update plan for ' + item.name + '. Refresh installed status and check the signed catalogue again.';
      }
      return;
    }
    reviewLines.push(
      item.name + ': ' + installedVersion + ' → ' + signedProduct.version
      + ' · ' + platformFormat.label
      + ' · Minimum OS ' + signedArtifact.minimumOsVersion
    );
  }

  const approved = window.confirm(
    'Review these signed Brightdesk updates before queuing them:\n\n'
    + reviewLines.join('\n')
    + '\n\nBrightdesk will download and verify the signed installer packages only. It will not install or restart these apps. You must open each installer separately and complete the operating-system steps.'
  );
  if (!approved) return;

  const format = platformFormat.format;
  let queued = 0;
  for (const item of planned) {
    try {
      await window.brightdesk.enqueueProductOperation({
        productId: item.id,
        operation: 'update',
        format
      });
      queued += 1;
    } catch (error) {
      if (status) {
        status.hidden = false;
        status.textContent = 'Queued ' + queued + ' update(s). ' + item.name + ': '
          + (error.message || 'Could not queue this update.');
      }
    }
  }

  state.productOperationJobs = await window.brightdesk.listProductOperations();
  renderProductOperationQueue();
  if (status) {
    status.hidden = false;
    status.textContent = 'Queued ' + queued + ' verified update package(s). The operating-system installers still require your separate approval.';
  }
}

function renderAppManager() {
  const grid = $('app-manager-grid'); grid.innerHTML = '';
  const homeView = state.view === 'home';
  const managerPresentation = getAppManagerViewState({
    view: state.view,
    query: state.managerQuery,
    filter: state.managerFilter,
    sort: state.managerSort,
    layout: state.managerView
  });
  const updateAvailableIds = catalog
    .filter(item => hasSignedProductUpdate(item.id))
    .map(item => item.id);
  const filteredCatalog = sortAppCatalogue(filterAppCatalogue(catalog, {
    query: managerPresentation.query,
    filter: managerPresentation.filter,
    suiteProductIds: state.installedApps,
    installations: state.osInstalledProducts,
    updateAvailableIds
  }), {
    sort: managerPresentation.sort,
    suiteProductIds: state.installedApps,
    installations: state.osInstalledProducts,
    updateAvailableIds
  });
  $('manager-controls').hidden = !managerPresentation.controlsVisible;
  grid.classList.toggle('manager-list-view', managerPresentation.layout === 'list');
  $('app-manager-search').value = managerPresentation.query;
  $('app-manager-filter').value = managerPresentation.filter;
  $('app-manager-sort').value = managerPresentation.sort;
  $('app-manager-grid-view').setAttribute('aria-pressed', String(managerPresentation.layout === 'grid'));
  $('app-manager-list-view').setAttribute('aria-pressed', String(managerPresentation.layout === 'list'));
  const updateAllTargets = catalog.filter(item => hasSignedProductUpdate(item.id));
  $('queue-all-updates').hidden = homeView || updateAllTargets.length === 0;
  const emptyState = $('app-manager-empty');
  emptyState.hidden = filteredCatalog.length > 0;
  emptyState.textContent = state.managerQuery || state.managerFilter !== 'all'
    ? 'No products match the current search and filter.'
    : 'No products are available in this view.';
  $('manager-title').textContent = homeView ? t('home.productsTitle') : (state.setupComplete ? t('manager.manageTitle') : t('manager.chooseTitle'));
  $('manager-description').textContent = homeView ? t('home.productsDescription') : (state.setupComplete ? t('manager.manageDesc') : t('manager.chooseDesc'));
  $('manager-note').textContent = t('manager.note');
  $('finish-app-setup').textContent = state.setupComplete ? t('manager.done') : t('manager.installSelected');
  filteredCatalog.forEach(item => {
    const canInstall = item.availability === 'available';
    const selected = state.firstRunSelection.has(item.id);
    const isInstalled = installedApp(item.id);
    const osInstallation = state.osInstalledProducts[item.id];
    const isPortableAppImage = osInstallation?.source === 'linux-appimage-desktop-entry';
    const updateAvailable = hasSignedProductUpdate(item.id);
    const versionLabels = getAppManagerVersionLabels({
      suiteVersion: item.moduleVersion,
      installation: osInstallation,
      updateAvailable,
      latestVersion: state.releaseCatalogue?.releaseVersion
    });
    const card = document.createElement('article'); card.className = 'app-card'; card.dataset.appId = item.id;
    const header = document.createElement('div'); header.className = 'app-card-header';
    const icon = document.createElement('img'); icon.className = 'app-icon-image app-card-app-icon'; icon.src = appIconPath(item); icon.alt = `${item.name} icon`; icon.width = 48; icon.height = 48;
    const heading = document.createElement('div'); heading.className = 'app-card-heading';
    const name = document.createElement('b'); name.textContent = item.name;
    const subtitle = document.createElement('small'); subtitle.textContent = item.subtitle;
    const stateChip = document.createElement('span'); stateChip.className = `app-status-chip ${!canInstall ? 'development' : (isInstalled ? 'installed' : 'available')}`;
    stateChip.textContent = !canInstall ? 'In development' : t(isInstalled ? 'manager.inWorkspace' : 'manager.notInstalled');
    heading.append(name, subtitle, stateChip);
    if (osInstallation?.installed === true) {
      const osChip = document.createElement('span');
      osChip.className = isPortableAppImage ? 'app-status-chip os-portable' : 'app-status-chip os-installed';
      osChip.textContent = isPortableAppImage
        ? (osInstallation.version
          ? `Portable AppImage registered · v${osInstallation.version}`
          : 'Portable AppImage registered · version unknown')
        : (versionLabels.installed || 'Installed on this device · version unknown');
      heading.append(osChip);
    }
    if (updateAvailable) {
      const updateChip = document.createElement('span');
      updateChip.className = 'app-status-chip update-available';
      updateChip.textContent = versionLabels.update || 'Update available';
      heading.append(updateChip);
    } else if (osInstallation?.installed === false) {
      const osChip = document.createElement('span');
      osChip.className = 'app-status-chip os-not-installed';
      osChip.textContent = 'Not installed on this device';
      heading.append(osChip);
    } else if (osInstallation?.installed === null) {
      const osChip = document.createElement('span');
      osChip.className = 'app-status-chip os-unknown';
      osChip.textContent = 'OS installation not confirmed';
      osChip.title = 'Brightdesk could not confirm an operating-system installation record. Portable installations that are not registered with the operating system may still exist.';
      heading.append(osChip);
    }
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
    const version = document.createElement('span'); version.className = 'module-version'; version.textContent = versionLabels.suite;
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
        open.textContent = 'Open in Suite'; open.setAttribute('aria-label', `Open ${item.name} in Brightdesk Suite`);
        open.addEventListener('click', async () => {
          try { await window.brightdesk.openApplication(item.id); }
          catch (error) { alert(error.message || `Could not open ${item.name}.`); }
        }); footer.append(open);
      }
      if (osInstallation?.installed === true) {
        const openInstalled = document.createElement('button');
        openInstalled.type = 'button';
        openInstalled.className = 'secondary small-action app-install-action';
        openInstalled.textContent = isPortableAppImage ? 'Run AppImage' : 'Open installed app';
        openInstalled.setAttribute('aria-label', isPortableAppImage
          ? `Run portable Brightdesk ${item.name} AppImage`
          : `Open installed Brightdesk ${item.name}`);
        openInstalled.addEventListener('click', async () => {
          openInstalled.disabled = true;
          const status = $('release-catalogue-status');
          try {
            const result = await window.brightdesk.openInstalledProduct(item.id);
            if (!result?.ok) throw new Error('The installed application could not be opened.');
            if (status) {
              status.hidden = false;
              status.textContent = result.kind === 'linux-appimage'
                ? `Launched the verified portable Brightdesk ${item.name} AppImage. It is not a DEB installation.`
                : `Opened installed Brightdesk ${item.name}.`;
            }
          } catch (error) {
            if (status) {
              status.hidden = false;
              status.textContent = error.message || `Could not open installed Brightdesk ${item.name}.`;
            }
          } finally {
            openInstalled.disabled = false;
          }
        });
        footer.append(openInstalled);
      }

      const canUninstallStandalone = osInstallation?.installed === true && (
        (window.brightdesk.platform === 'win32'
          && osInstallation.source === 'windows-uninstall-registry'
          && typeof osInstallation.uninstallerPath === 'string')
        || (window.brightdesk.platform === 'darwin'
          && osInstallation.source === 'macos-app-bundle')
        || (window.brightdesk.platform === 'linux'
          && osInstallation.source === 'dpkg-deb-package'
          && osInstallation.packageName === 'brightdesk-' + item.id)
        || (window.brightdesk.platform === 'linux'
          && osInstallation.source === 'linux-appimage-desktop-entry'
          && typeof osInstallation.desktopFile === 'string')
      );
      if (canUninstallStandalone) {
        const uninstall = document.createElement('button');
        uninstall.type = 'button';
        uninstall.className = 'secondary small-action app-install-action';
        uninstall.textContent = isPortableAppImage ? 'Remove AppImage' : 'Uninstall from device';
        uninstall.setAttribute('aria-label', uninstall.textContent + ' ' + item.name);
        uninstall.disabled = state.productOperationJobs.some(job =>
          job.productId === item.id && ['queued', 'running'].includes(job.state)
        );
        uninstall.addEventListener('click', async () => {
          uninstall.disabled = true;
          const status = $('release-catalogue-status');
          if (status) {
            status.hidden = false;
            status.textContent = 'Adding ' + item.name + ' to the safe uninstall queue…';
          }
          try {
            await window.brightdesk.enqueueProductOperation({ productId: item.id, operation: 'uninstall' });
            state.productOperationJobs = await window.brightdesk.listProductOperations();
            renderProductOperationQueue();
            renderAppManager();
            if (status) status.textContent = 'Queued the standalone ' + item.name + ' uninstall. Brightdesk will ask for confirmation before removing the application.';
          } catch (error) {
            uninstall.disabled = false;
            if (status) {
              status.hidden = false;
              status.textContent = error.message || 'Brightdesk could not queue this uninstall.';
            }
          }
        });
        footer.append(uninstall);
      }

      const action = document.createElement('button'); action.className = isInstalled ? 'secondary small-action app-install-action' : 'primary small-action app-install-action';
      action.textContent = t(isInstalled ? 'manager.remove' : 'manager.install');
      action.setAttribute('aria-label', `${t(isInstalled ? 'manager.remove' : 'manager.install')} ${item.name}`);
      action.addEventListener('click', () => toggleAppInstall(item.id)); footer.append(action);
      if (state.releaseCatalogue?.accepted === true && supportsVerifiedInstallerDownload()) {
        const downloadOptions = window.brightdesk.platform === 'linux'
          ? [
              { format: 'deb', label: updateAvailable ? 'Download DEB update' : 'Download DEB' },
              { format: 'appimage', label: 'Download AppImage (portable)' }
            ]
          : [{ format: null, label: updateAvailable ? 'Download update' : 'Download installer' }];
        const confirmedInstalled = osInstallation?.installed === true;
        const availableDownloadOptions = confirmedInstalled
          ? (updateAvailable ? downloadOptions.filter(option => option.format !== 'appimage') : [])
          : downloadOptions;
        const activeOperation = state.productOperationJobs.find(job =>
          job.productId === item.id && ['queued', 'running'].includes(job.state)
        );

        availableDownloadOptions.forEach(option => {
          const operation = confirmedInstalled && updateAvailable ? 'update' : 'install';
          const queueButton = document.createElement('button');
          queueButton.type = 'button';
          queueButton.className = 'secondary small-action app-install-action';
          queueButton.textContent = activeOperation
            ? 'Operation queued'
            : option.label.replace(/^Download/, 'Queue');
          queueButton.disabled = Boolean(activeOperation);
          queueButton.setAttribute('aria-label', queueButton.textContent + ' for ' + item.name);
          queueButton.addEventListener('click', async () => {
            const status = $('release-catalogue-status');
            queueButton.disabled = true;
            if (status) {
              status.hidden = false;
              status.textContent = 'Adding ' + item.name + ' to the verified installer queue…';
            }
            try {
              await window.brightdesk.enqueueProductOperation({
                productId: item.id,
                operation,
                format: option.format
              });
              state.productOperationJobs = await window.brightdesk.listProductOperations();
              renderProductOperationQueue();
              renderAppManager();
              if (status) {
                status.textContent = 'Queued ' + item.name + '. Brightdesk will verify the official package before offering it to the operating system.';
              }
            } catch (error) {
              queueButton.disabled = false;
              if (status) {
                status.hidden = false;
                status.textContent = error.message || 'Could not queue the Brightdesk installer operation.';
              }
            }
          });
          footer.append(queueButton);
        });
      }
    }
    card.append(header, description, footer); grid.append(card);
  });
  renderProductOperationQueue();
}
function toggleAppInstall(id) {
  if (!installableCatalog.some(item => item.id === id) || launchAppId) return;
  if (installedApp(id)) {
    const product = catalog.find(item => item.id === id);
    const confirmation = t('manager.removeConfirm')
      .replace('{product}', t('apps.' + id));
    if (!window.confirm(confirmation)) return;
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
    if (state.app === 'pages') applyPageLayout(); else editor.removeAttribute('style');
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
function setApp(app){if((launchAppId && app !== launchAppId) || !(configs[app] || genericConfigs[app]) || !installedApp(app))return;state.app=app;state.view='workspace';state.ribbonTab='home';render();persist();}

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
$('refresh-app-status').addEventListener('click', async () => {
  const button = $('refresh-app-status');
  const status = $('release-catalogue-status');
  button.disabled = true;
  try {
    const installations = await refreshInstalledProductStates();
    const installedCount = installations.filter(item => item.installed === true).length;
    const unknownCount = installations.filter(item => item.installed === null).length;
    const notInstalledCount = installations.filter(item => item.installed === false).length;
    if (status) {
      status.hidden = false;
      status.textContent = `Checked the operating-system records: ${installedCount} confirmed installed, ${notInstalledCount} confirmed not installed, ${unknownCount} unknown. Unknown can include portable installations that are not registered with the operating system.`;
    }
  } catch (error) {
    if (status) {
      status.hidden = false;
      status.textContent = error.message || 'The operating-system installation status could not be refreshed.';
    }
  } finally {
    button.disabled = false;
  }
});
$('app-manager-search').addEventListener('input', event => {
  state.managerQuery = event.target.value;
  renderAppManager();
});
$('app-manager-filter').addEventListener('change', event => {
  state.managerFilter = event.target.value;
  renderAppManager();
});
$('app-manager-sort').addEventListener('change', event => {
  state.managerSort = event.target.value;
  renderAppManager();
});
$('app-manager-grid-view').addEventListener('click', () => {
  state.managerView = 'grid';
  renderAppManager();
});
$('app-manager-list-view').addEventListener('click', () => {
  state.managerView = 'list';
  renderAppManager();
});
$('queue-all-updates').addEventListener('click', prepareAllSignedUpdates);
$('display-language').addEventListener('change',event=>changeDisplayLanguage(event.target.value));
$('proofing-language').addEventListener('change',event=>changeProofingLanguage(event.target.value));
$('dictionary-search').addEventListener('input',renderAvailableDictionaryCatalogue);
$('proofing-dictionary').addEventListener('change',event=>{state.selectedDictionary=event.target.value;localStorage.setItem('brightdesk-selected-dictionary',state.selectedDictionary);renderToolbar();});
$('check-current-document').addEventListener('click',checkCurrentDocumentSpelling);
$('back-to-apps').addEventListener('click',()=>{state.view='manager';render();});
$('finish-app-setup').addEventListener('click',()=>{if(state.setupComplete){state.view='home';render();}else completeAppSetup();});
$('doc-title').addEventListener('change',()=>{activeDoc().title=$('doc-title').value;persist();});
editor.addEventListener('input',()=>{activeDoc().html=editor.innerHTML;persist();});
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
$('export-button').addEventListener('click',exportCurrent);$('open-button').addEventListener('click',openFile);$('save-project').addEventListener('click',saveProject);
$('updates-button').addEventListener('click', async () => {
  const button = $('updates-button');
  const status = $('release-catalogue-status');
  button.disabled = true;
  status.hidden = false;
  status.textContent = 'Checking the official Brightdesk signed release catalogue…';
  try {
    const result = await window.brightdesk.checkReleaseCatalogue();
    state.releaseCatalogue = result?.accepted === true ? result : null;
    if (state.view === 'manager') renderAppManager();
    if (result?.status === 'not-configured') {
      status.textContent = 'Signed release checks are not active in this build yet. Brightdesk must first approve and pin its public signing key.';
    } else if (result?.status === 'update-available') {
      status.textContent = `Brightdesk ${result.releaseVersion} is available. The verified catalogue lists ${result.repositoryCount} repositories and ${result.artifactCount} installers. Verified installer downloads are available below. Installation still requires you to open the installer yourself.`;
    } else if (result?.status === 'current') {
      status.textContent = `Brightdesk ${result.releaseVersion} is current. The signed catalogue covers ${result.repositoryCount} repositories and ${result.artifactCount} installers.`;
    } else {
      status.textContent = result?.message || 'The signed release catalogue could not be checked.';
    }
  } catch (error) {
    status.textContent = error.message || 'The signed release catalogue could not be checked.';
  } finally {
    button.disabled = false;
  }
});
window.brightdesk.onUpdateState?.(handleUpdateState);
window.brightdesk.onProductOperationState?.(snapshot => {
  if (Array.isArray(snapshot?.jobs)) {
    const previousRemovalResults = new Map(state.productOperationJobs
      .filter(job => job.operation === 'uninstall' && job.state === 'completed')
      .map(job => [job.id, Boolean(job.result?.uninstalled || job.result?.packageRemoved || job.result?.registeredPathRemoved)]));
    state.productOperationJobs = snapshot.jobs;
    renderProductOperationQueue();
    const newNativeRemoval = state.productOperationJobs.some(job =>
      job.operation === 'uninstall'
      && job.state === 'completed'
      && (job.result?.uninstalled || job.result?.packageRemoved || job.result?.registeredPathRemoved)
      && !previousRemovalResults.get(job.id)
    );
    if (newNativeRemoval) {
      refreshInstalledProductStates({ rerender: false })
        .then(() => { if (state.view === 'manager') renderAppManager(); })
        .catch(error => console.warn('Brightdesk could not refresh installation state after uninstall.', error));
    }
  }
});
loadLocal();
(async()=>{
  try {
    const version = await window.brightdesk.getVersion();
    if (version) { $('footer-version').textContent = `Brightdesk ${version}`; }
  } catch (error) { console.warn('The desktop version could not be read.', error); }
  try { await refreshLanguageData(); } catch(error) { console.error('Language packs could not be loaded.',error); }
  try { await refreshDictionaries(); } catch(error) { console.error('Spelling dictionaries could not be loaded.',error); }
  if (!launchAppId) {
    try { await refreshInstalledProductStates({ rerender: false }); }
    catch(error) { console.warn('Operating-system installation status could not be loaded.',error); }
  }
  try {
    const operations = await window.brightdesk.listProductOperations?.();
    if (Array.isArray(operations)) state.productOperationJobs = operations;
  } catch (error) {
    console.warn('Brightdesk local product-operation history could not be read.', error);
  }
  render();
})();
