const $ = (id) => document.getElementById(id);
const t = (key, values) => window.BrightdeskI18n.t(key, values);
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
const { orderProductIds, orderProductCatalog, resolveAppSetup, setProductVisibility, getNavigationProducts } = window.BrightdeskAppSetupPolicy;
const catalog = orderProductCatalog(fullCatalog);
const installableCatalog = catalog.filter(item => item.availability === 'available');
const state = {
  app: launchAppId || 'pages', view: 'workspace', docs: structuredClone(defaults),
  todoView: 'my-day', todoQuery: '',
  selectedCell: { row: 0, col: 0 }, update: null, notifications: [], ribbonTab: 'home',
  installedApps: [], hiddenProducts: [], setupComplete: false, firstRunSelection: new Set(installableCatalog.map(item => item.id)),
  slideTheme: 'lavender', focusMode: false, editorZoom: 100, sheetZoom: 100,
  languageCatalog: [], installedLanguagePacks: [], spellCheckerLanguages: [], usesNativeMacSpellChecker: false,
  displayLanguage: 'en-AU', proofingLanguage: 'en-AU',
  installedDictionaries: [], dictionaryCatalogue: [], selectedDictionary: localStorage.getItem('brightdesk-selected-dictionary') || ''
};
const editor = $('editor'), sheetWrap = $('sheet-wrap'), slideWrap = $('slide-wrap'), notesWrap = $('notes-wrap');
const pageLayout = window.BrightdeskPageLayout;

let firstLanguageChoice = false;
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
    firstLanguageChoice = !localStorage.getItem('brightdesk-display-language');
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

// Grid or List, for Home and for Apps. Without a saved choice it is the grid.
const PRODUCT_VIEW_KEY = 'brightdesk-product-view-v1';
const productView = () => localStorage.getItem(PRODUCT_VIEW_KEY) === 'list' ? 'list' : 'grid';
const productViewButtons = [...document.querySelectorAll('[data-product-view]')];
function showProductView() {
  const view = productView();
  $('app-manager-grid').classList.toggle('list-view', view === 'list');
  productViewButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.productView === view)));
}
productViewButtons.forEach(button => button.addEventListener('click', () => {
  localStorage.setItem(PRODUCT_VIEW_KEY, button.dataset.productView);
  showProductView();
}));

function renderAppManager() {
  const grid = $('app-manager-grid'); grid.innerHTML = '';
  showProductView();
  $('suite-version').textContent = state.suiteVersion ? `${updateName('suite')} · ${t('card.version', { version: state.suiteVersion })}` : '';
  const homeView = state.view === 'home';
  const checking = !state.products;
  const inUse = item => Boolean(state.products?.[item.id]?.running);
  // Home offers all ten products. Apps holds the installed ones, with those in use first.
  const shown = homeView ? catalog : catalog.filter(item => installedApp(item.id)).sort((left, right) => inUse(right) - inUse(left));
  $('manager-title').textContent = homeView ? t('home.productsTitle') : t('installed.title');
  $('manager-description').textContent = homeView ? t('home.productsDescription') : t('installed.description');
  $('manager-note').textContent = t('installed.note');
  $('finish-app-setup').textContent = state.setupComplete ? t('manager.done') : t('manager.installSelected');
  if (!shown.length) {
    const empty = document.createElement('div'); empty.className = 'app-empty';
    const text = document.createElement('p'); text.textContent = t('installed.none');
    const home = document.createElement('button'); home.type = 'button'; home.className = 'primary small-action'; home.textContent = t('installed.seeAll');
    home.addEventListener('click', () => { state.view = 'home'; render(); });
    empty.append(text, home); grid.append(empty);
  }
  shown.forEach(item => {
    const canInstall = item.availability === 'available';
    const selected = state.firstRunSelection.has(item.id);
    const isInstalled = !checking && installedApp(item.id);
    const download = productDownloads[item.id] || null;
    const card = document.createElement('article'); card.className = 'app-card'; card.dataset.appId = item.id;
    const header = document.createElement('div'); header.className = 'app-card-header';
    const icon = document.createElement('img'); icon.className = 'app-icon-image app-card-app-icon'; icon.src = appIconPath(item); icon.alt = `${item.name} icon`; icon.width = 48; icon.height = 48;
    const heading = document.createElement('div'); heading.className = 'app-card-heading';
    // "To Do" is one name, so it never breaks across two lines.
    const name = document.createElement('b'); name.textContent = item.name.replace('To Do', 'To\u00a0Do');
    const subtitle = document.createElement('small'); subtitle.textContent = t(`apps.${item.id}Subtitle`);
    const stateChip = document.createElement('span'); stateChip.className = `app-status-chip ${!canInstall ? 'development' : (checking ? 'checking' : (isInstalled ? 'installed' : 'available'))}`;
    stateChip.textContent = !canInstall ? 'In development' : t(checking ? 'status.checking' : (inUse(item) ? 'status.running' : (isInstalled ? 'status.installed' : 'status.missing')));
    heading.append(name, subtitle, stateChip);
    const menuWrap = document.createElement('div'); menuWrap.className = 'app-card-menu-wrap';
    const menuTrigger = document.createElement('button'); menuTrigger.type = 'button'; menuTrigger.className = 'app-card-menu-trigger'; menuTrigger.title = t('card.more', { name: item.name }); menuTrigger.setAttribute('aria-label', menuTrigger.title); menuTrigger.setAttribute('aria-haspopup', 'menu'); menuTrigger.setAttribute('aria-expanded', 'false');
    const menuIcon = document.createElement('img'); menuIcon.src = 'assets/icons/more.svg'; menuIcon.alt = ''; menuIcon.setAttribute('aria-hidden', 'true'); menuTrigger.append(menuIcon);
    const menu = document.createElement('div'); menu.className = 'app-card-menu'; menu.setAttribute('role', 'menu'); menu.hidden = true;
    const hiddenFromSidebar = state.hiddenProducts.includes(item.id);
    const visibilityAction = document.createElement('button'); visibilityAction.type = 'button'; visibilityAction.className = 'app-card-menu-item'; visibilityAction.setAttribute('role', 'menuitemcheckbox'); visibilityAction.setAttribute('aria-checked', String(!hiddenFromSidebar)); visibilityAction.textContent = t(hiddenFromSidebar ? 'action.show' : 'action.hide'); visibilityAction.disabled = !isInstalled;
    visibilityAction.addEventListener('click', () => {
      if (!isInstalled) return;
      state.hiddenProducts = setProductVisibility(state.hiddenProducts, state.installedApps, item.id, !hiddenFromSidebar);
      saveAppSetup(); render();
    });
    const addMenuAction = (label, run) => {
      const button = document.createElement('button'); button.type = 'button'; button.className = 'app-card-menu-item';
      button.setAttribute('role', 'menuitem'); button.textContent = label;
      button.addEventListener('click', () => manageProduct(item.id, run)); menu.append(button);
    };
    addMenuAction(t('action.update'), fetchProduct);
    menu.append(visibilityAction);
    addMenuAction(t('action.uninstall'), id => window.brightdesk.uninstallProduct(id, state.displayLanguage));
    // Everything in this menu is about an installed program.
    menuWrap.hidden = !isInstalled;
    menuTrigger.addEventListener('click', () => {
      const shouldOpen = menu.hidden;
      document.querySelectorAll('.app-card-menu').forEach(openMenu => { openMenu.hidden = true; openMenu.closest('.app-card-menu-wrap')?.querySelector('.app-card-menu-trigger')?.setAttribute('aria-expanded', 'false'); });
      menu.hidden = !shouldOpen;
      menuTrigger.setAttribute('aria-expanded', String(shouldOpen));
      if (shouldOpen) menu.querySelector('button:not(:disabled)')?.focus();
    });
    menuWrap.addEventListener('keydown', event => {
      if (menu.hidden) return;
      if (event.key === 'Escape') { menuTrigger.focus(); return; }
      const choices = [...menu.querySelectorAll('button:not(:disabled)')];
      const current = choices.indexOf(document.activeElement);
      const target = { ArrowDown: current + 1, ArrowUp: current < 0 ? -1 : current - 1, Home: 0, End: -1 }[event.key];
      if (target === undefined || !choices.length) return;
      event.preventDefault();
      choices.at(target % choices.length).focus();
    });
    menuWrap.append(menuTrigger, menu); header.append(icon, heading, menuWrap);
    const description = document.createElement('p'); description.textContent = t(`apps.${item.id}Description`);
    const footer = document.createElement('div'); footer.className = 'app-card-footer app-card-actions';
    const version = document.createElement('span'); version.className = 'module-version'; version.textContent = state.products?.[item.id]?.version ? `${t('card.version', { version: state.products[item.id].version })}${state.productUpdates?.[item.id] ? ` · ${t('card.newer', { version: state.productUpdates[item.id] })}` : ''}` : '';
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
        const open = document.createElement('button'); open.className = `${download?.stage === 'ready' ? 'secondary app-download-action' : 'primary'} small-action app-install-action`;
        open.textContent = t('action.open'); open.setAttribute('aria-label', `${t('action.open')} ${item.name}`);
        open.addEventListener('click', () => manageProduct(item.id, window.brightdesk.openApplication)); footer.append(open);
      }
      const addAction = (label, style, run, press = () => manageProduct(item.id, run)) => {
        const button = document.createElement('button'); button.type = 'button'; button.className = `${style} small-action app-install-action`;
        button.textContent = label; button.setAttribute('aria-label', `${label} ${item.name}`);
        button.addEventListener('click', press); footer.append(button);
      };
      if (isFetching(item.id)) addAction(t('uninstall.cancel'), 'secondary app-download-action', null, event => { event.currentTarget.disabled = true; window.brightdesk.cancelProduct(item.id); });
      else if (download?.stage === 'ready') addAction(t('action.openInstaller'), 'primary', openProductInstaller);
      else if (download) addAction(t('action.tryAgain'), 'primary', fetchProduct);
      else if (!isInstalled) addAction(t('action.install'), 'primary', fetchProduct);
      if (checking) footer.querySelector('button').disabled = true;
    }
    const message = document.createElement('p'); message.className = 'app-card-message'; message.setAttribute('role', 'status');
    message.textContent = state.productMessages?.[item.id] || ''; message.hidden = !message.textContent;
    message.classList.toggle('alert', download?.stage === 'stopped');
    card.append(header, description, footer, message); grid.append(card);
    // The progress takes the place of the message, so every card keeps its four parts.
    if (['waiting', 'downloading', 'ready'].includes(download?.stage)) card.append(downloadStatus(item, download, message));
  });
}
// One app is fetched at a time and the others wait for their turn. Kept by app:
// { stage: 'waiting' | 'downloading' | 'ready' | 'stopped', percent, received, total }.
const productDownloads = {};
const isFetching = id => ['waiting', 'downloading'].includes(productDownloads[id]?.stage);
// A new message replaces the older ones, except where an app is still being worked on or can be tried again.
function setProductMessage(id, message) {
  const keep = ([other, text]) => productDownloads[other]?.stage === 'stopped' || text === t('card.working');
  state.productMessages = { ...Object.fromEntries(Object.entries(state.productMessages || {}).filter(keep)), [id]: message };
}
function downloadStatus(item, download, message) {
  const status = document.createElement('div'); status.className = `app-card-message app-download ${download.stage}`;
  const track = document.createElement('div'); track.className = 'app-download-track';
  const bar = document.createElement('div'); bar.className = 'app-download-bar'; track.append(bar);
  status.append(track);
  if (download.stage === 'downloading') {
    track.setAttribute('role', 'progressbar'); track.setAttribute('aria-label', item.name); track.setAttribute('aria-valuemin', '0'); track.setAttribute('aria-valuemax', '100');
    const line = document.createElement('div'); line.className = 'app-download-line';
    const words = document.createElement('b'); const size = document.createElement('span'); size.dir = 'ltr';
    line.append(words, size); status.append(line);
    message.remove(); paintDownload(status, download);
  } else {
    message.textContent = download.stage === 'waiting' ? t('download.waiting') : (message.textContent || t('download.ready')); message.hidden = false; status.append(message);
  }
  return status;
}
function paintDownload(status, { percent, received, total }) {
  const megabytes = bytes => (bytes / 1e6).toFixed(total < 1e7 ? 1 : 0);
  const words = t('download.progress', { percent });
  status.querySelector('.app-download-bar').style.width = `${percent}%`;
  status.querySelector('.app-download-track').setAttribute('aria-valuenow', String(percent));
  status.querySelector('.app-download-track').setAttribute('aria-valuetext', words);
  status.querySelector('b').textContent = words;
  status.querySelector('span').textContent = `${megabytes(received)} / ${megabytes(total)} MB`;
}
// Drawing the cards again replaces the button that was pressed, so the keyboard goes to the one in its place.
function renderCard(id) {
  const focused = document.activeElement;
  // Several apps can be going at once, so the card in use may be another one than the card that changed.
  const place = focused === document.body ? id : focused?.closest('#app-manager-grid [data-app-id]')?.dataset.appId;
  const words = focused?.textContent;
  render();
  if (!place) return;
  const buttons = [...$('app-manager-grid').querySelectorAll(`[data-app-id="${place}"] .app-install-action`)];
  (buttons.find(button => button.textContent === words) || buttons.at(-1))?.focus({ preventScroll: true });
}
window.brightdesk.onProductProgress?.(({ id, waiting, percent, received, total }) => {
  const known = productDownloads[id];
  productDownloads[id] = waiting ? { stage: 'waiting' } : { stage: 'downloading', percent, received, total };
  const status = known?.stage === 'downloading' && $('app-manager-grid').querySelector(`[data-app-id="${id}"] .app-download`);
  if (status) { paintDownload(status, productDownloads[id]); return; }
  // An update can start in the bell. Its progress and Cancel are on the card of the app.
  // A download whose turn has come starts by itself, so it must not take the person to another page.
  if (known?.stage !== 'waiting') {
    closeNotifications();
    if (!['home', 'manager'].includes(state.view)) state.view = 'manager';
  }
  setProductMessage(id, '');
  renderCard(id);
});
async function fetchProduct(id) {
  if (!isFetching(id)) delete productDownloads[id];
  let result = null;
  try { result = await window.brightdesk.getProduct(id); return result; }
  finally {
    // "Busy" means that this app was asked for twice. Its first download goes on.
    if (result?.reason !== 'busy') {
      const before = productDownloads[id];
      const stage = result?.ready ? 'ready' : (['stopped', 'offline', 'refused', 'noSpace'].includes(result?.reason) ? 'stopped' : null);
      if (stage) productDownloads[id] = { stage }; else delete productDownloads[id];
      if (before || stage) { setProductMessage(id, stage === 'stopped' ? t(`result.${result.reason}`) : ''); renderCard(id); }
    }
  }
}
async function openProductInstaller(id) {
  const before = productDownloads[id];
  productDownloads[id] = { stage: 'stopped' };
  const result = await window.brightdesk.openInstaller(id);
  if (result?.opened) delete productDownloads[id];
  else if (result?.reason === 'busy') productDownloads[id] = before;
  return result;
}
// What is installed comes from the computer, never from a saved list in the Suite.
async function refreshProducts() {
  if (launchAppId) return;
  [state.products, state.suiteVersion] = await Promise.all([window.brightdesk.listProducts(), window.brightdesk.getVersion()]);
  state.installedApps = orderProductIds(installableCatalog.map(item => item.id).filter(id => state.products[id]?.installed));
  state.hiddenProducts = state.hiddenProducts.filter(id => state.installedApps.includes(id));
  state.setupComplete = true;
  if (state.view === 'workspace') state.view = 'home';
  settleUpdates();
}
const { listUpdates, updateKeys, keepNewer, findCompleted } = window.BrightdeskUpdateNotices;
const NO_UPDATES = Object.freeze({ suite: null, products: {} });
function readSaved(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
const updateName = id => id === 'suite' ? 'Brightdesk Office Suite' : appLabel(id);
const updateNotice = () => state.notifications.find(item => item.status === 'updates');
const pendingUpdates = () => updateNotice()?.updates?.products ? updateNotice().updates : NO_UPDATES;
const seenUpdates = () => readSaved('brightdesk-seen-updates-v1', []);
function installedVersions() {
  return { suite: state.suiteVersion, ...Object.fromEntries(state.installedApps.map(id => [id, state.products[id].version])) };
}
// Keeps exactly one notice, up to date with what is still waiting.
function showPendingUpdates(pending, { popUp = false } = {}) {
  const waiting = listUpdates(pending);
  const previous = updateNotice();
  state.productUpdates = pending.products;
  state.notifications = state.notifications.filter(item => item !== previous);
  if (waiting.length) {
    const apps = Object.keys(pending.products).length > 0;
    const installed = installedVersions();
    const ready = pending.suite && pending.ready === pending.suite
      ? (pending.installsOnClose ? ' The Suite installs its update when you close it.' : '') : '';
    addNotification({
      title: waiting.length === 1 ? 'An update is ready' : (pending.suite && apps ? 'Updates are ready for the Suite and your apps' : 'Updates are ready for your apps'),
      message: `${waiting.map(([id, version]) => `${updateName(id)} ${version} (you have ${installed[id]})`).join(', ')}.${ready}`,
      status: 'updates', action: 'show-updates', updates: pending, quiet: !popUp
    });
  } else {
    // Close only a question about updates. "Update installed" may be showing.
    if ($('notification-toast').querySelector('.notification-update-actions')) $('notification-toast').hidden = true;
    saveNotificationHistory(); renderNotifications();
  }
}
async function checkUpdates(reason) {
  const result = await window.brightdesk.findUpdates(reason);
  if (!result) return;
  const known = pendingUpdates();
  // After a failed check, keep what was already known instead of forgetting it.
  const pending = result.failed
    ? keepNewer({ suite: result.suite || known.suite, products: { ...known.products, ...result.products } }, installedVersions())
    : { suite: result.suite, products: result.products };
  if (reason !== 'opened' && known.ready === pending.suite) Object.assign(pending, { ready: known.ready, installsOnClose: known.installsOnClose });
  const keys = updateKeys(pending);
  const seen = seenUpdates().filter(key => result.failed || keys.includes(key));
  localStorage.setItem('brightdesk-seen-updates-v1', JSON.stringify(seen));
  const isNew = keys.some(key => !updateKeys(known).includes(key));
  const wanted = keys.some(key => !seen.includes(key));
  showPendingUpdates(pending, { popUp: wanted && (reason === 'opened' || (reason === 'timer' && isNew)) });
  if (reason === 'requested') {
    $('update-message').hidden = false;
    $('update-message').textContent = result.failed ? t('bell.failed') : (keys.length ? 'Updates are ready. See below.' : t('bell.none'));
  }
  render();
}
// Compares the computer with the last visit: reports finished updates and drops them from the notice.
function settleUpdates() {
  const installed = installedVersions();
  const finished = findCompleted(readSaved('brightdesk-versions-v1', {}), installed);
  localStorage.setItem('brightdesk-versions-v1', JSON.stringify(installed));
  const known = pendingUpdates();
  const left = keepNewer(known, installed);
  if (updateKeys(left).length !== updateKeys(known).length) showPendingUpdates(left.suite ? { ...known, ...left } : left);
  if (finished.length) addNotification({ title: finished.length === 1 ? 'Update installed' : 'Updates installed', message: `${finished.map(([id, version]) => `${updateName(id)} is now version ${version}`).join(', ')}.`, status: 'updated' });
}
// Once an update has been seen it never pops up again. It stays in the bell until it is installed.
function rememberUpdatesSeen() {
  $('notification-toast').hidden = true;
  localStorage.setItem('brightdesk-seen-updates-v1', JSON.stringify([...new Set([...seenUpdates(), ...updateKeys(pendingUpdates())])]));
  markNotificationsRead();
}
// Later: the person stays on the current version, also when updates are automatic.
async function postponeUpdates({ keepVersion }) {
  const pending = pendingUpdates();
  rememberUpdatesSeen();
  if (keepVersion && pending.suite) {
    try { await window.brightdesk.declineSuiteUpdate(pending.suite); } catch (error) { reportUpdateCheck(error); }
  }
}
function addUpdateActions(host, updates, { popUp = false } = {}) {
  const add = (label, style, run) => {
    const button = document.createElement('button'); button.type = 'button'; button.className = `${style} small-action`; button.textContent = label;
    button.addEventListener('click', run); host.append(button);
  };
  const apps = Object.keys(updates?.products || {});
  if (updates?.suite) add(updates.ready === updates.suite ? 'Restart and update' : 'Update Suite', 'primary', () => updateSuite(updates));
  if (apps.length === 1) add(`Update ${catalog.find(item => item.id === apps[0]).name.replace('Brightdesk ', '')}`, updates.suite ? 'secondary' : 'primary', () => runUpdate(() => fetchProduct(apps[0])));
  if (apps.length > 1) add('See apps', updates.suite ? 'secondary' : 'primary', () => { closeNotifications(); state.view = 'manager'; render(); });
  if (popUp) add('Later', 'secondary', () => postponeUpdates({ keepVersion: true }));
}
function reportUpdateCheck(error) {
  console.warn('Updates could not be checked.', error);
  $('update-message').hidden = false; $('update-message').textContent = t('bell.failed');
}
window.addEventListener('brightdesk-check-updates', () => { checkUpdates('requested').catch(reportUpdateCheck); });
async function manageProduct(id, action) {
  if (productDownloads[id]?.stage === 'stopped') delete productDownloads[id];
  setProductMessage(id, t('card.working'));
  renderAppManager();
  let message = '';
  try {
    const result = await action(id);
    message = result?.reason ? t(`result.${result.reason}`, { name: appLabel(id), version: result.version }) : (result?.message || '');
  }
  catch (error) { message = error.message.replace(/^Error invoking remote method '[^']+': (Error: )?/, ''); }
  setProductMessage(id, message);
  try { await refreshProducts(); } catch (error) { console.error('Installed products could not be read.', error); }
  renderCard(id);
  // A program needs a moment to start before the computer lists it as running.
  if (action === window.brightdesk.openApplication) setTimeout(refreshAfterChange, 3000);
}
function completeAppSetup() {
  const selected = orderProductIds([...state.firstRunSelection].filter(id => installableCatalog.some(item => item.id === id)));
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
  // People look for their own language by its own name.
  const name = document.createElement('b'); name.textContent = pack.nativeName; name.lang = pack.code;
  const subtitle = document.createElement('small'); subtitle.textContent = `${pack.name} · ${pack.code}`;
  heading.append(name, subtitle); header.append(icon, heading);
  const footer = document.createElement('div'); footer.className = 'app-card-footer';
  const stateLabel = document.createElement('span'); stateLabel.className = installed ? 'app-state installed' : 'app-state';
  stateLabel.textContent = pack.code === 'en-AU' ? t('language.defaultProtected') : (installed ? t('language.protected') : ''); footer.append(stateLabel);
  if (installed) {
    // Installed language resources are bundled catalogue data and remain read-only.
  } else {
    const install = document.createElement('button'); install.className = 'primary small-action'; install.textContent = t('action.install');
    install.addEventListener('click', () => installLanguagePack(pack.code)); footer.append(install);
  }
  card.append(header, footer); return card;
}
function renderLanguageManager() {
  const installedGrid = $('installed-language-grid'), availableGrid = $('available-language-grid');
  installedGrid.innerHTML = ''; availableGrid.innerHTML = '';
  const display = $('display-language'), proofing = $('proofing-language');
  display.innerHTML = ''; proofing.innerHTML = '';
  const displayPlaceholder = document.createElement('option'); displayPlaceholder.value = ''; displayPlaceholder.textContent = t('language.selectDisplay'); display.append(displayPlaceholder);
  const proofingPlaceholder = document.createElement('option'); proofingPlaceholder.value = ''; proofingPlaceholder.textContent = t('language.selectProofing'); proofing.append(proofingPlaceholder);
  // All languages are in the list. Choosing one that is not installed yet installs it.
  for (const pack of [...state.languageCatalog].sort((left, right) => left.nativeName.localeCompare(right.nativeName))) {
    const displayOption = document.createElement('option'); displayOption.value = pack.code; displayOption.textContent = pack.nativeName; displayOption.lang = pack.code; display.append(displayOption);
  }
  for (const pack of state.installedLanguagePacks) {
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
    card.title = source.textContent; card.append(header, description, source, footer); grid.append(card);
  }
  select.value = state.selectedDictionary;
  $('dictionary-status').textContent = state.installedDictionaries.length
    ? `${t('dictionary.installed')}: ${state.installedDictionaries.length}` : '';
  $('installed-dictionary-title').hidden = !state.installedDictionaries.length;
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
  count.textContent = t('dictionary.count', { shown: visible.length, total: matching.length });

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
        : t('dictionary.licence', { licence: item.license });
    const source = document.createElement('small'); source.className = 'dictionary-source';
    source.textContent = item.installed
      ? `Verified local pack · provenance revision ${item.upstreamRevision.slice(0, 8)}`
      : available
        ? 'Official Brightdesk resource pack'
        : `Brightdesk official pack: not yet published · provenance record ${item.upstream}@${item.upstreamRevision.slice(0, 8)}`;
    const footer = document.createElement('div'); footer.className = 'app-card-footer';
    const status = document.createElement('span'); status.className = item.installed ? 'app-state installed' : 'app-state';
    status.textContent = item.installed ? t('status.installed') : available ? '' : t('dictionary.later'); footer.append(status);
    const install = document.createElement('button');
    install.className = item.installed || !available ? 'secondary small-action' : 'primary small-action';
    install.textContent = t('action.install'); install.hidden = item.installed || !available;
    install.disabled = item.installed || !available; install.dataset.dictionaryId = item.id;
    if (available && !item.installed) install.addEventListener('click', () => installCatalogueDictionary(item.id));
    footer.append(install);
    card.title = source.textContent; card.append(header, description, source, footer); grid.append(card);
  }
  if (!visible.length) {
    const empty = document.createElement('p'); empty.className = 'language-empty'; empty.textContent = t('dictionary.noMatch'); grid.append(empty);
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
  state.view = 'languages'; render();
  try { await refreshLanguageData(); await refreshDictionaries(); } catch (error) { console.error(error); $('language-status').textContent = error.message; }
  render();
}
// The first time, the Suite starts in the language of the computer. After that the person's choice stays.
async function followComputerLanguage() {
  if (launchAppId || !firstLanguageChoice) return;
  const code = window.BrightdeskI18n.pickLanguage(navigator.languages || [navigator.language], state.languageCatalog);
  if (code && code !== state.displayLanguage) await changeDisplayLanguage(code);
}
async function installLanguagePack(code) {
  try {
    await window.brightdesk.installLanguagePack(code);
    await refreshLanguageData(); render(); $('language-status').textContent = t('language.packInstalled');
  } catch (error) { $('language-status').textContent = error.message; }
}
async function changeDisplayLanguage(code) {
  if (!state.languageCatalog.some(pack => pack.code === code)) return;
  if (!installedPack(code)) {
    try { await window.brightdesk.installLanguagePack(code); }
    catch (error) { renderLanguageManager(); $('language-status').textContent = error.message; return; }
  }
  state.displayLanguage = code; localStorage.setItem('brightdesk-display-language', code);
  await refreshLanguageData();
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
  // First, so that the window can never stay empty. Nothing is drawn before this function ends.
  document.documentElement.classList.add('suite-started');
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
  const suitePage = home || manager || files || (languages && !launchAppId);
  document.body.classList.toggle('suite-navigation', suitePage && !launchAppId);
  $('sidebar-section-label').textContent = languages ? t('sidebar.settings') : (suitePage ? t('sidebar.workspace') : t('sidebar.yourApps'));
  $('sidebar-section-label').hidden = Boolean(launchAppId);
  $('home-nav').hidden = !suitePage || Boolean(launchAppId);
  $('app-centre-nav').hidden = !suitePage || Boolean(launchAppId);
  $('files-nav').hidden = !suitePage || Boolean(launchAppId);
  // The Suite does not show Voice. Each product keeps its own Voice and Dictate buttons.
  $('voice-conversion-nav').hidden = true;
  $('home-nav').classList.toggle('active', home);
  $('app-centre-nav').classList.toggle('active', manager);
  $('files-nav').classList.toggle('active', files);
  $('voice-conversion-nav').classList.toggle('active', false);
  $('home-nav').setAttribute('aria-current', home ? 'page' : 'false');
  $('app-centre-nav').setAttribute('aria-current', manager ? 'page' : 'false');
  $('files-nav').setAttribute('aria-current', files ? 'page' : 'false');
  $('dynamic-app-nav').hidden = suitePage || languages;
  $('app-manager').hidden = !(home || manager);
  $('app-manager').classList.toggle('home-view', home);
  $('app-manager').querySelector('.settings-toolbar').hidden = home || !launchAppId;
  $('app-manager').querySelector('.manager-bottom').hidden = home;
  $('files-manager').hidden = !files;
  $('language-manager').hidden = !languages;
  $('appearance-section').hidden = Boolean(launchAppId);
  // Documents are open in their own programs, so the Suite has none to check.
  $('language-manager').querySelector('.dictionary-check-card').hidden = !launchAppId;
  $('workspace').hidden = suitePage || files || languages;
  $('welcome').hidden = suitePage || files || languages || ['todo','lists','forms','planner','database','loop'].includes(state.app);
  $('app-title').textContent = home ? t('home.title') : (manager ? t('sidebar.applications') : (files ? t('sidebar.files') : (languages ? t(launchAppId ? 'language.title' : 'settings.title') : (catalog.find(item => item.id === state.app)?.name || state.app))));
  $('top-actions').hidden = languages && Boolean(launchAppId);
  $('save-status').hidden = suitePage || files || languages;
  $('open-button').hidden = suitePage || files || languages;
  $('save-project').hidden = suitePage || files || languages;
  $('export-button').hidden = suitePage || files || languages;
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
  button.title = t('bell.title');
  button.setAttribute('aria-label', unread ? `${button.title} (${unread})` : button.title);
  if (!state.notifications.length) {
    const empty = document.createElement('p'); empty.className = 'notification-empty'; empty.textContent = t('bell.empty'); list.append(empty); return;
  }
  state.notifications.forEach(item => {
    const card = document.createElement('article'); card.className = `notification-item${item.read ? '' : ' unread'}`;
    const heading = document.createElement('b'); heading.textContent = item.title;
    const message = document.createElement('p'); message.textContent = item.message;
    const time = document.createElement('small'); time.textContent = new Date(item.createdAt).toLocaleString(state.displayLanguage);
    const content = document.createElement('div'); content.className = 'notification-item-copy'; content.append(heading, message, time); card.append(content);
    if (item.action === 'download-update' || item.action === 'install-update') {
      const action = document.createElement('button'); action.type = 'button'; action.className = 'secondary small-action notification-action';
      action.textContent = item.action === 'download-update' ? 'Download update' : 'Install update';
      action.addEventListener('click', () => runNotificationAction(item.id)); card.append(action);
    }
    if (item.action === 'show-updates') {
      const actions = document.createElement('div'); actions.className = 'notification-update-actions';
      addUpdateActions(actions, item.updates); content.append(actions);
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
  const isUpdate = item.action === 'show-updates';
  dismiss.addEventListener('click', () => { if (isUpdate) postponeUpdates({ keepVersion: false }); else host.hidden = true; });
  if (isUpdate) {
    const actions = document.createElement('div'); actions.className = 'notification-update-actions';
    addUpdateActions(actions, item.updates, { popUp: true });
    const help = document.createElement('p'); help.textContent = 'Choose Later to keep the version you have. The update will wait in the bell.';
    copy.append(help, actions); card.append(copy, dismiss);
  } else card.append(copy, view, dismiss);
  host.append(card); host.hidden = false;
  if (notificationToastTimer) clearTimeout(notificationToastTimer);
  // An update waits for an answer. Other messages leave by themselves.
  if (isUpdate) return;
  notificationToastTimer = window.setTimeout(() => { host.hidden = true; }, 9000);
}
function addNotification({ title, message, status, action = null, updates = null, quiet = false }) {
  const duplicate = state.notifications.find(item => item.status === status && item.message === message && Date.now() - new Date(item.createdAt).getTime() < 60000);
  if (duplicate) return duplicate;
  const item = { id: `notification-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, title, message, status, action, updates, createdAt: new Date().toISOString(), read: quiet };
  state.notifications.unshift(item);
  state.notifications = state.notifications.slice(0, 30);
  saveNotificationHistory(); renderNotifications(); if (!quiet) showNotificationToast(item);
  return item;
}
function markNotificationsRead() {
  state.notifications = state.notifications.map(item => ({ ...item, read: true }));
  saveNotificationHistory(); renderNotifications();
}
function clearNotifications() {
  // An update that is still waiting stays, so that it can always be installed later.
  state.notifications = state.notifications.filter(item => item.status === 'updates');
  saveNotificationHistory(); renderNotifications();
}
async function runUpdate(run) {
  rememberUpdatesSeen();
  $('notification-panel').hidden = false; $('open-notifications').setAttribute('aria-expanded', 'true'); markNotificationsRead();
  const status = $('update-message'); status.hidden = false; status.textContent = 'Getting the update…';
  try { status.textContent = (await run())?.message || ''; status.hidden = !status.textContent; }
  catch (error) { console.warn('The update failed.', error); status.textContent = 'The update did not work. You still have the version you had. Try again later.'; }
}
function updateSuite(updates) {
  return runUpdate(() => updates.ready === updates.suite ? window.brightdesk.installUpdate() : window.brightdesk.getSuiteUpdate());
}
function closeNotifications() {
  $('notification-panel').hidden = true; $('open-notifications').setAttribute('aria-expanded', 'false');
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
  // A new version is announced once, by checkUpdates.
  if (updateState.status === 'downloaded') {
    const pending = { ...pendingUpdates(), suite: updateState.version, ready: updateState.version, installsOnClose: updateState.installsOnClose };
    const known = pendingUpdates().ready === pending.ready;
    showPendingUpdates(pending, { popUp: !known && !seenUpdates().includes(`suite@${updateState.version}`) });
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
$('files-nav').addEventListener('click',()=>{if(launchAppId)return;$('recent-message').hidden=true;state.view = 'files';render();refreshRecentWork().catch(error => console.error('Recent work could not be read.', error));});
$('voice-conversion-nav').addEventListener('click', async () => {
  if (launchAppId) return;
  const button = $('voice-conversion-nav');
  button.disabled = true;
  try { await window.brightdesk.openVoiceConversion(); }
  catch (error) { alert('Brightdesk Voice could not open: ' + (error?.message || 'conversion-failed')); }
  finally { button.disabled = false; }
});
$('open-settings').addEventListener('click',()=>{if (!launchAppId) openLanguageManager();});
$('open-notifications').addEventListener('click',()=>{const panel=$('notification-panel');$('notification-toast').hidden=true;panel.hidden=!panel.hidden;$('open-notifications').setAttribute('aria-expanded',String(!panel.hidden));if(!panel.hidden)rememberUpdatesSeen();});
$('clear-notifications').addEventListener('click',clearNotifications);
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!$('notification-panel').hidden){$('notification-panel').hidden=true;$('open-notifications').setAttribute('aria-expanded','false');}});
// A click anywhere else closes the bell.
document.addEventListener('pointerdown', event => {
  if (!$('notification-panel').hidden && !event.target.closest('#notification-panel, #open-notifications, #notification-toast')) closeNotifications();
});
const appearanceOptions = [...document.querySelectorAll('input[name="appearance"]')];
function showAppearance(value) { (appearanceOptions.find(option => option.value === value) || appearanceOptions[0]).checked = true; }
let appearance = window.brightdesk.appearance;
showAppearance(appearance);
appearanceOptions.forEach(option => option.addEventListener('change', async () => {
  try { appearance = await window.brightdesk.setAppearance(option.value); }
  catch (error) { console.error('The appearance could not be saved.', error); showAppearance(appearance); $('language-status').textContent = 'The appearance could not be changed. Try again.'; }
}));
// Ctrl (Cmd on a Mac) with 1, 2 or 3 goes to Home, Apps or Files. With a comma it opens Settings.
const SHORTCUTS = { 1: 'home-nav', 2: 'app-centre-nav', 3: 'files-nav', ',': 'open-settings' };
document.addEventListener('keydown', event => {
  if (launchAppId || event.altKey || event.shiftKey || !(window.brightdesk.platform === 'darwin' ? event.metaKey : event.ctrlKey)) return;
  if (!Object.hasOwn(SHORTCUTS, event.key)) return;
  event.preventDefault(); closeNotifications(); $(SHORTCUTS[event.key]).click();
});
$('manage-languages').addEventListener('click',openLanguageManager);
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
window.brightdesk.onUpdateState?.(handleUpdateState);
loadLocal();
(async()=>{
  try {
    const version = await window.brightdesk.getVersion();
    if (version) { $('footer-version').textContent = `Brightdesk ${version}`; }
  } catch (error) { console.warn('The desktop version could not be read.', error); }
  try { await refreshLanguageData(); } catch(error) { console.error('Language packs could not be loaded.',error); }
  try { await followComputerLanguage(); } catch (error) { console.warn('The language of this computer could not be used.', error); }
  // Home is there at once. The cards say Checking until the computer has answered.
  if (!launchAppId) { state.setupComplete = true; state.view = 'home'; render(); }
  try { await refreshDictionaries(); } catch(error) { console.error('Spelling dictionaries could not be loaded.',error); }
  try { await refreshProducts(); } catch (error) { state.products ??= {}; console.error('Installed products could not be read.', error); }
  render();
  // Last, so that it can compare with what is really installed.
  if (!launchAppId) checkUpdates('opened').catch(reportUpdateCheck);
})();
// The programs write these lists while they are used, so the open Files page keeps looking.
let recentWorkShown = '';
function renderRecentWork(work) {
  const rows = work.map(item => ({
    ...item,
    app: catalog.find(entry => entry.id === item.productId),
    installed: Boolean(state.products?.[item.productId]?.installed),
    time: window.BrightdeskRecentWork.describeTime(item.changedAt, Date.now(), state.displayLanguage, t('files.justNow'))
  }));
  rows.forEach(row => { row.program = row.installed ? row.app.name : t('files.notInstalled', { name: row.app.name }); });
  const next = JSON.stringify(rows);
  // A redraw would take the keyboard focus away, so it only happens after a change.
  if (next === recentWorkShown) return;
  recentWorkShown = next;
  const focused = document.activeElement?.dataset?.recentWork;
  $('recent-list').replaceChildren(...rows.map(row => {
    const line = document.createElement('li');
    const button = document.createElement('button'); button.type = 'button'; button.className = 'recent-item';
    button.dataset.recentWork = `${row.productId}/${row.id}`; button.disabled = !row.installed;
    const icon = document.createElement('img'); icon.src = appIconPath(row.app); icon.alt = '';
    const label = document.createElement('span');
    const title = document.createElement('b'); title.textContent = row.title; title.dir = 'auto';
    const program = document.createElement('small'); program.textContent = row.program;
    const time = document.createElement('time'); time.dateTime = new Date(row.changedAt).toISOString(); time.textContent = row.time;
    label.append(title, program); button.append(icon, label, time);
    button.addEventListener('click', () => openRecentWork(row));
    line.append(button); return line;
  }));
  $('recent-empty').hidden = rows.length > 0;
  [...$('recent-list').querySelectorAll('button')].find(button => button.dataset.recentWork === focused)?.focus();
}
function showRecentMessage(message) { $('recent-message').textContent = message; $('recent-message').hidden = !message; }
async function refreshRecentWork() {
  if (launchAppId || state.view !== 'files') return [];
  const work = await window.brightdesk.listRecentWork() || [];
  renderRecentWork(work);
  return work;
}
async function openRecentWork({ productId, id, title, app }) {
  showRecentMessage('');
  try {
    const work = await refreshRecentWork();
    if (!work.some(item => item.productId === productId && item.id === id)) {
      showRecentMessage(t('files.missing', { title, name: app.name }));
      return;
    }
    await window.brightdesk.openApplication(productId);
  } catch (error) { showRecentMessage(error.message.replace(/^Error invoking remote method '[^']+': (Error: )?/, '')); }
}
const reportRecentWork = error => console.error('Recent work could not be read.', error);
if (!launchAppId) {
  setInterval(() => { if (!document.hidden) refreshRecentWork().catch(reportRecentWork); }, 2000);
}
// Programs can be installed or removed while the Suite is open.
function refreshAfterChange() {
  if (launchAppId) return;
  const before = JSON.stringify(state.products);
  // Redraw only after a real change: a redraw closes an open menu.
  refreshProducts().then(() => { if (JSON.stringify(state.products) !== before) render(); },
    error => console.error('Installed products could not be read.', error));
}
window.addEventListener('focus', refreshAfterChange);
if (!launchAppId) {
  setInterval(() => checkUpdates('timer').catch(reportUpdateCheck), 6 * 60 * 60 * 1000);
}
