'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { JSDOM, VirtualConsole } = require('jsdom');

const PAGE = path.join(__dirname, '..', 'src', 'index.html');
const PRODUCT_WORKSPACES = {
  pages: 'editor', sheets: 'sheet-wrap', slides: 'slide-wrap', notes: 'notes-wrap', database: 'database-wrap',
  forms: 'forms-wrap', lists: 'lists-wrap', planner: 'planner-wrap', todo: 'todo-wrap', loop: 'workspace-app-wrap'
};

// Runs the real page and its scripts with a stand-in for the Electron preload bridge.
async function startSuite(launchAppId, { changes = {}, stored = new Map(), calls = [], bridge = {} } = {}) {
  const problems = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', error => problems.push(error.detail?.message || error.message));
  virtualConsole.on('error', (...values) => problems.push(values.map(String).join(' ')));
  const replies = {
    getVersion: '0.1.0',
    listLanguagePacks: { available: [], installed: [], spellCheckerLanguages: [] },
    listDictionaries: [],
    listDictionaryCatalogue: [],
    listProducts: Object.fromEntries(Object.keys(PRODUCT_WORKSPACES).map(id => [id, { installed: ['pages', 'notes'].includes(id), version: ['pages', 'notes'].includes(id) ? '0.1.0' : null, running: id === 'notes' }])),
    getUpdateSettings: { mode: 'manual' },
    findUpdates: { suite: '0.3.0', products: { pages: '0.2.0' }, failed: 0 },
    getProduct: { opened: false, message: 'Brightdesk Sheets has not been released yet, so there is nothing to download.' },
    ...changes
  };
  const dom = await JSDOM.fromFile(PAGE, {
    url: pathToFileURL(PAGE).href,
    runScripts: 'dangerously',
    resources: 'usable',
    virtualConsole,
    beforeParse(window) {
      window.structuredClone = structuredClone;
      // jsdom offers no localStorage for file: pages; Electron does.
      Object.defineProperty(window, 'localStorage', { value: {
        getItem: key => stored.get(String(key)) ?? null,
        setItem: (key, value) => { stored.set(String(key), String(value)); },
        removeItem: key => { stored.delete(String(key)); }
      } });
      window.brightdesk = new Proxy({ launchAppId, ...bridge }, {
        get: (target, key) => key in target ? target[key]
          : String(key).startsWith('on') ? () => () => {}
            : (...values) => { calls.push([key, ...values]); return Promise.resolve(replies[key] ?? null); }
      });
    }
  });
  if (dom.window.document.readyState !== 'complete') {
    await new Promise(resolve => dom.window.addEventListener('load', resolve, { once: true }));
  }
  await new Promise(resolve => setTimeout(resolve, 50));
  return { dom, problems };
}

test('the Suite window starts without script errors and shows the app manager on first run', async () => {
  const { dom, problems } = await startSuite(null);
  try {
    assert.deepEqual(problems, []);
    assert.equal(dom.window.document.getElementById('app-manager').hidden, false);
    for (const id of ['open-button', 'save-project', 'export-button']) {
      assert.equal(dom.window.document.getElementById(id).hidden, true, `${id} must stay hidden outside a document`);
    }
  } finally {
    dom.window.close();
  }
});

// The page has buttons for documents that the Suite itself never shows. They must not be seen while it opens.
test('the Suite draws nothing until its first real page is ready', async () => {
  let answer;
  const version = new Promise(resolve => { answer = resolve; });
  const { dom, problems } = await startSuite(null, { changes: { getVersion: version } });
  const { document } = dom.window;
  const shown = () => dom.window.getComputedStyle(document.body).visibility !== 'hidden';
  try {
    assert.equal(document.getElementById('save-project').hidden, false, 'the old buttons are still on the page here');
    assert.equal(shown(), false, 'so the page must not be drawn yet');
    answer('0.1.0');
    await new Promise(resolve => setTimeout(resolve, 50));
    assert.equal(shown(), true);
    assert.equal(document.getElementById('save-project').hidden, true);
    assert.deepEqual(problems, []);
  } finally {
    dom.window.close();
  }
});

test('the Suite side bar shows Home, Apps and Files on every page, and never Voice', async () => {
  const { dom, problems } = await startSuite(null);
  const { document } = dom.window;
  try {
    for (const page of ['home-nav', 'app-centre-nav', 'files-nav']) {
      document.getElementById(page).click();
      await new Promise(resolve => setTimeout(resolve, 30));
      const shown = [...document.querySelectorAll('.sidebar .suite-nav, .sidebar .manager-nav')].filter(item => !item.closest('[hidden]')).map(item => item.id);
      assert.deepEqual(shown, ['home-nav', 'app-centre-nav', 'files-nav'], page);
    }
    assert.deepEqual(problems, []);
  } finally {
    dom.window.close();
  }
});

for (const [productId, workspaceId] of Object.entries(PRODUCT_WORKSPACES)) {
  test(`the ${productId} workspace opens without script errors`, async () => {
    const { dom, problems } = await startSuite(productId);
    try {
      assert.deepEqual(problems, []);
      for (const id of Object.values(PRODUCT_WORKSPACES)) {
        assert.equal(dom.window.document.getElementById(id).hidden, id !== workspaceId, id);
      }
    } finally {
      dom.window.close();
    }
  });
}

test('focus mode in Pages switches on without a script error', async () => {
  const { dom, problems } = await startSuite('pages');
  try {
    const { document } = dom.window;
    const button = pattern => [...document.querySelectorAll('#ribbon-tabs button, #toolbar button')]
      .find(item => pattern.test(item.textContent.trim()));
    button(/^(ribbon\.)?view$/i).click();
    button(/focus ?mode$/i).click();
    assert.deepEqual(problems, []);
    assert.equal(document.getElementById('workspace').classList.contains('focus-mode'), true);
    assert.equal(document.getElementById('workspace').classList.contains('todo-mode'), false);
  } finally {
    dom.window.close();
  }
});

test('the buttons follow what is really installed on the computer', async () => {
  const { dom } = await startSuite(null);
  try {
    const { document } = dom.window;
    const labels = id => [...document.querySelectorAll(`[data-app-id="${id}"] .app-install-action`)].map(button => button.textContent);
    const card = id => document.querySelector(`[data-app-id="${id}"]`);
    assert.deepEqual(labels('pages'), ['Open']);
    assert.deepEqual([...card('pages').querySelectorAll('.app-card-menu-item')].map(button => button.textContent), ['Update', 'Hide from Switch product', 'Uninstall']);
    assert.deepEqual(labels('sheets'), ['Install']);
    assert.equal(card('pages').querySelector('.app-card-menu-wrap').hidden, false);
    assert.equal(card('sheets').querySelector('.app-card-menu-wrap').hidden, true);
    const menu = card('pages').querySelector('.app-card-menu');
    card('pages').querySelector('.app-card-menu-trigger').click();
    assert.equal(menu.hidden, false);
    dom.window.dispatchEvent(new dom.window.Event('focus'));
    await new Promise(resolve => setTimeout(resolve, 50));
    assert.equal(card('pages').querySelector('.app-card-menu').hidden, false, 'returning to the window must not close the menu');
    document.body.click();
    assert.equal(menu.hidden, true);
    card('pages').querySelector('.app-card-menu-trigger').click();
    document.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Escape' }));
    assert.equal(menu.hidden, true);
    document.querySelector('[data-app-id="sheets"] .app-install-action').click();
    await new Promise(resolve => setTimeout(resolve, 50));
    assert.match(document.querySelector('[data-app-id="sheets"] .app-card-message').textContent, /has not been released yet/);
    assert.deepEqual(labels('sheets'), ['Install']);
  } finally {
    dom.window.close();
  }
});

test('Apps shows only installed apps with those in use first, and Home shows all ten', async () => {
  const { dom } = await startSuite(null);
  try {
    const { document } = dom.window;
    await new Promise(resolve => setTimeout(resolve, 50));
    const cards = () => [...document.querySelectorAll('.app-card')].map(card => `${card.dataset.appId}: ${card.querySelector('.app-status-chip').textContent}`);
    document.getElementById('app-centre-nav').click();
    assert.deepEqual(cards(), ['notes: In use', 'pages: Installed']);
    assert.equal(document.querySelector('[data-app-id="pages"] .module-version').textContent, 'Version 0.1.0 · 0.2.0 is available');
    document.getElementById('home-nav').click();
    assert.equal(cards().length, 10);
  } finally {
    dom.window.close();
  }
});

const installed = (pages, notes) => Object.fromEntries(Object.keys(PRODUCT_WORKSPACES).map(id => [id, { installed: ['pages', 'notes'].includes(id), version: { pages, notes }[id] ?? null, running: false }]));
async function visit(memory, changes, check) {
  const calls = [];
  const { dom, problems } = await startSuite(null, { changes, stored: memory, calls });
  try {
    const { document } = dom.window;
    const prompt = document.getElementById('notification-toast');
    await check({
      document, calls, window: dom.window, prompt,
      buttons: host => [...host.querySelectorAll('.notification-update-actions button')].map(button => button.textContent),
      press: async (host, label) => { [...host.querySelectorAll('button')].find(button => button.textContent === label).click(); await new Promise(resolve => setTimeout(resolve, 20)); },
      notices: () => [...document.querySelectorAll('.notification-item')].map(item => item.querySelector('b').textContent),
      badge: () => !document.getElementById('notification-count').hidden
    });
    assert.deepEqual(problems, []);
  } finally {
    dom.window.close();
  }
}

test('an update asks once, waits in the bell after Later, and leaves when it is installed', async () => {
  const memory = new Map();
  const found = { findUpdates: { suite: '0.2.0', products: { pages: '0.2.0' }, failed: 0 }, listProducts: installed('0.1.0', '0.1.0') };
  await visit(memory, found, async ({ prompt, buttons, press, calls, notices, badge, document }) => {
    assert.equal(prompt.hidden, false);
    assert.deepEqual(buttons(prompt), ['Update Suite', 'Update Pages', 'Later']);
    assert.match(prompt.textContent, /Brightdesk Office Suite 0\.2\.0 \(you have 0\.1\.0\), .*Pages 0\.2\.0 \(you have 0\.1\.0\)/);
    await press(prompt, 'Later');
    assert.equal(prompt.hidden, true);
    assert.deepEqual(calls.filter(([name]) => name === 'declineSuiteUpdate'), [['declineSuiteUpdate', '0.2.0']]);
    assert.equal(badge(), false);
    assert.deepEqual(notices(), ['Updates are ready for the Suite and your apps']);
    document.getElementById('clear-notifications').click();
    assert.equal(notices().length, 1, 'Clear all must not lose a waiting update');
  });
  await visit(memory, found, async ({ prompt, document, buttons, badge }) => {
    assert.equal(prompt.hidden, true, 'the same update must not ask twice');
    assert.equal(badge(), false);
    assert.deepEqual(buttons(document.getElementById('notification-list')), ['Update Suite', 'Update Pages']);
  });
  await visit(memory, { findUpdates: { suite: '0.2.0', products: {}, failed: 0 }, listProducts: installed('0.2.0', '0.1.0') }, async ({ notices, document, buttons }) => {
    assert.deepEqual(notices().sort(), ['An update is ready', 'Update installed']);
    assert.match(document.getElementById('notification-list').textContent, /Brightdesk Pages is now version 0\.2\.0/);
    assert.deepEqual(buttons(document.getElementById('notification-list')), ['Update Suite']);
  });
  await visit(new Map([...memory].filter(([key]) => key === 'brightdesk-versions-v1').map(([key]) => [key, JSON.stringify({ suite: '0.1.0', pages: '0.1.0' })])), { findUpdates: { suite: null, products: {}, failed: 0 }, listProducts: installed('0.2.0', '0.1.0') }, async ({ prompt }) => {
    assert.equal(prompt.hidden, false, 'a finished update is announced');
    assert.match(prompt.textContent, /Update installed/);
  });
  await visit(memory, { findUpdates: { suite: '0.3.0', products: {}, failed: 0 }, listProducts: installed('0.2.0', '0.1.0') }, async ({ prompt }) => {
    assert.equal(prompt.hidden, false, 'a newer version is news again');
    assert.match(prompt.textContent, /Brightdesk Office Suite 0\.3\.0/);
  });
});

test('an update seen in the bell does not pop up again, and a failed check forgets nothing', async () => {
  const memory = new Map();
  const listProducts = installed('0.1.0', '0.1.0');
  await visit(memory, { findUpdates: { suite: null, products: { pages: '0.2.0' }, failed: 0 }, listProducts }, async ({ document, prompt }) => {
    document.getElementById('open-notifications').click();
    assert.equal(prompt.hidden, true);
  });
  await visit(memory, { findUpdates: { suite: null, products: {}, failed: 2 }, listProducts }, async ({ prompt, notices }) => {
    assert.equal(prompt.hidden, true);
    assert.deepEqual(notices(), ['An update is ready']);
  });
});

test('an automatic Suite update speaks up when it is ready, and an old download is not offered later', async () => {
  const memory = new Map();
  const listProducts = installed('0.1.0', '0.1.0');
  await visit(memory, { findUpdates: { suite: null, products: {}, failed: 0 }, listProducts }, async ({ window, prompt, buttons }) => {
    assert.equal(prompt.hidden, true);
    window.handleUpdateState({ status: 'downloaded', version: '0.2.0', installsOnClose: true });
    assert.equal(prompt.hidden, false);
    assert.deepEqual(buttons(prompt), ['Restart and update', 'Later']);
    assert.match(prompt.textContent, /installs its update when you close it/);
  });
  await visit(memory, { findUpdates: { suite: '0.2.0', products: {}, failed: 0 }, listProducts }, async ({ prompt, buttons }) => {
    assert.deepEqual(buttons(prompt), ['Update Suite', 'Later']);
  });
});

test('the cogwheel opens Settings, with the sidebar and bell still there to leave by', async () => {
  const { dom, problems } = await startSuite(null);
  try {
    const { document } = dom.window;
    document.getElementById('open-settings').click();
    await new Promise(resolve => setTimeout(resolve, 50));
    assert.deepEqual(problems, []);
    assert.equal(document.getElementById('language-manager').hidden, false);
    assert.equal(document.getElementById('app-title').textContent, 'Settings');
    for (const id of ['home-nav', 'app-centre-nav', 'files-nav', 'top-actions', 'open-notifications']) {
      assert.equal(document.getElementById(id).hidden, false, `${id} must stay visible on Language settings`);
    }
    for (const id of ['open-button', 'save-project', 'export-button', 'workspace']) {
      assert.equal(document.getElementById(id).hidden, true, `${id} must stay hidden on Language settings`);
    }
    document.getElementById('app-centre-nav').click();
    assert.equal(document.getElementById('app-manager').hidden, false);
    assert.equal(document.getElementById('language-manager').hidden, true);
    assert.equal(document.querySelector('.settings-toolbar').hidden, true, 'languages are opened from the cogwheel only');
  } finally {
    dom.window.close();
  }
});

test('Files shows only recent work, stays up to date and opens the app that made it', async () => {
  const now = Date.now();
  const letter = { productId: 'pages', id: 'pages', title: 'Letter', changedAt: now - 5 * 60 * 1000 };
  const budget = { productId: 'sheets', id: 'sheets', title: 'Budget', changedAt: now - 10 * 60 * 1000 };
  const ideas = { productId: 'notes', id: 'n1', title: '<b>Ideas</b>', changedAt: now };
  const calls = [];
  const { dom, problems } = await startSuite(null, { calls });
  const { document } = dom.window;
  // jsdom calls every page hidden; a hidden Suite does not keep looking.
  Object.defineProperty(document, 'hidden', { value: false });
  const settle = ms => new Promise(resolve => setTimeout(resolve, ms));
  const rows = () => [...document.querySelectorAll('.recent-item')].map(row => [row.querySelector('b').textContent, row.querySelector('small').textContent, row.querySelector('time').textContent, row.disabled]);
  let work = [];
  const bridge = dom.window.brightdesk;
  dom.window.brightdesk = new Proxy(bridge, { get: (target, key) => key === 'listRecentWork' ? async () => work : target[key] });
  try {
    document.getElementById('files-nav').click(); await settle(30);
    assert.equal(document.getElementById('recent-empty').hidden, false);
    assert.equal(document.querySelector('#files-manager .files-action-card'), null, 'nothing but recent work');

    work = [letter, budget];
    await settle(2100);
    assert.deepEqual(rows(), [['Letter', 'Brightdesk Pages', '5 minutes ago', false], ['Budget', 'Brightdesk Sheets is not installed', '10 minutes ago', true]]);
    assert.equal(document.getElementById('recent-empty').hidden, true);
    document.querySelector('.recent-item').focus();

    work = [ideas, letter, budget];
    await settle(2100);
    assert.deepEqual(rows()[0], ['<b>Ideas</b>', 'Brightdesk Notes', 'Just now', false], 'new work comes in at the top, and its title is only text');
    assert.equal(document.activeElement.dataset.recentWork, 'pages/pages', 'the keyboard stays where it was');

    document.querySelector('.recent-item').click(); await settle(30);
    assert.deepEqual(calls.filter(([name]) => name === 'openApplication'), [['openApplication', 'notes']]);

    const gone = document.querySelector('[data-recent-work="pages/pages"]');
    work = [ideas, budget];
    gone.click(); await settle(30);
    assert.equal(calls.filter(([name]) => name === 'openApplication').length, 1, 'deleted work opens nothing');
    assert.match(document.getElementById('recent-message').textContent, /“Letter” could not be found/);
    assert.deepEqual(problems, []);
  } finally {
    dom.window.close();
  }
});

const languagePack = code => JSON.parse(require('node:fs').readFileSync(path.join(__dirname, '..', 'src', 'languages', `${code}.json`), 'utf8'));
const { BUILTIN_LANGUAGES } = require('../src/language-service');

test('the Suite starts in the language of the computer once, and after that keeps the choice', async () => {
  const stored = new Map();
  const installed = [languagePack('en-AU')];
  const { dom, problems } = await startSuite(null, { stored, changes: { listLanguagePacks: { available: BUILTIN_LANGUAGES, installed, spellCheckerLanguages: [] } } });
  const { window } = dom;
  try {
    assert.equal(stored.get('brightdesk-display-language'), 'en-AU');
    const pick = wanted => window.BrightdeskI18n.pickLanguage(wanted, BUILTIN_LANGUAGES);
    assert.equal(pick(['pt-PT', 'en-US']), 'pt-BR', 'the same language from another place');
    assert.equal(pick(['xx-XX', 'ja']), 'ja-JP', 'the next language the person reads');
    assert.deepEqual(['zh', 'zh-SG', 'zh-HK', 'zh-Hant-TW', 'zh-Hans-CN'].map(tag => pick([tag])), ['zh-CN', 'zh-CN', 'zh-TW', 'zh-TW', 'zh-CN']);
    assert.equal(pick(['xx-XX']), null);
    assert.deepEqual(problems, []);
  } finally { window.close(); }
});

test('choosing Arabic installs it, turns the window around and translates the cards', async () => {
  const stored = new Map();
  const installed = [languagePack('en-AU')];
  const { dom, problems } = await startSuite(null, { stored, changes: { findUpdates: { suite: null, products: {}, failed: 0 }, listLanguagePacks: { available: BUILTIN_LANGUAGES, installed, spellCheckerLanguages: [] } } });
  const { window } = dom; const { document } = window;
  const bridge = window.brightdesk;
  window.brightdesk = new Proxy(bridge, { get: (target, key) => key === 'installLanguagePack' ? async code => { installed.push(languagePack(code)); } : target[key] });
  try {
    document.getElementById('open-settings').click(); await new Promise(resolve => setTimeout(resolve, 50));
    const choice = document.getElementById('display-language');
    assert.equal([...choice.options].filter(option => option.value).length, BUILTIN_LANGUAGES.length, 'every language can be chosen at once');
    choice.value = 'ar-SA'; choice.dispatchEvent(new window.Event('change')); await new Promise(resolve => setTimeout(resolve, 80));
    assert.equal(document.documentElement.dir, 'rtl');
    assert.equal(stored.get('brightdesk-display-language'), 'ar-SA');
    document.getElementById('home-nav').click();
    assert.equal(document.querySelector('[data-app-id="pages"] .app-install-action').textContent, 'فتح');
    assert.equal(document.querySelector('[data-app-id="sheets"] .app-install-action').textContent, 'تثبيت');
    assert.deepEqual(problems, []);
  } finally { window.close(); }
});

// A Suite with a download that the test controls.
async function startDownloads(check, changes = {}) {
  const calls = [];
  let report; const finishing = {};
  const bridge = {
    onProductProgress: callback => { report = callback; return () => {}; },
    getProduct: id => { calls.push(['getProduct', id]); return new Promise(resolve => { finishing[id] = finishing.last = resolve; }); },
  };
  const { dom, problems } = await startSuite(null, { changes: { listProducts: installed('0.1.0', '0.1.0'), findUpdates: { suite: null, products: {}, failed: 0 }, ...changes }, calls, bridge });
  try {
    const { document } = dom.window;
    const settle = () => new Promise(resolve => setTimeout(resolve, 20));
    const card = id => document.querySelector(`[data-app-id="${id}"]`);
    const buttons = id => [...card(id).querySelectorAll('.app-install-action')];
    await check({
      document, calls, card, buttons, settle,
      labels: id => buttons(id).map(button => button.textContent),
      press: async (id, label) => { buttons(id).find(button => button.textContent === label).click(); await settle(); },
      report: (id, percent) => report({ id, percent, received: percent * 1.2e6, total: 1.2e8 }),
      reportWaiting: id => report({ id, waiting: true }),
      finish: async (result, id = 'last') => { finishing[id](result); await settle(); },
      message: id => { const status = card(id).querySelector('p.app-card-message'); return status && !status.hidden ? status.textContent : ''; },
      bar: id => card(id).querySelector('[role="progressbar"]')
    });
    assert.deepEqual(problems, []);
  } finally {
    dom.window.close();
  }
}

test('a download shows its progress on its own card, then Open installer opens it', async () => {
  const opened = { opened: true, reason: 'installerOpen', message: 'x' };
  await startDownloads(async ({ document, calls, card, labels, press, report, finish, message, bar }) => {
    await press('sheets', 'Install');
    assert.equal(message('sheets'), 'Working…');
    report('sheets', 0);
    assert.deepEqual(labels('sheets'), ['Cancel']);
    assert.equal(document.activeElement.textContent, 'Cancel', 'the keyboard stays on the card');
    const drawn = card('sheets');
    report('sheets', 42);
    assert.equal(card('sheets'), drawn, 'progress must not draw the cards again');
    assert.equal(bar('sheets').getAttribute('aria-valuenow'), '42');
    assert.equal(bar('sheets').firstChild.style.width, '42%');
    assert.equal(card('sheets').querySelector('.app-download-line').textContent, 'Downloading 42%50 / 120 MB');
    assert.equal(card('sheets').children.length, 4, 'the parts of the cards must stay in line');
    assert.deepEqual([labels('database'), bar('database')], [['Install'], null]);
    await finish({ ready: true, version: '0.1.0', message: '' });
    assert.deepEqual([labels('sheets'), message('sheets'), bar('sheets')], [['Open installer'], 'Checked and ready', null]);
    assert.equal(document.activeElement.textContent, 'Open installer');
    assert.equal(calls.some(([name]) => name === 'openInstaller'), false, 'nothing opens by itself');
    await press('sheets', 'Open installer');
    assert.deepEqual(calls.filter(([name]) => name === 'openInstaller'), [['openInstaller', 'sheets']]);
    assert.deepEqual([labels('sheets'), message('sheets')], [['Install'], 'The installer is open. Follow its steps to finish.']);
  }, { openInstaller: opened });
});

test('Cancel stops the download and leaves the card as it was', async () => {
  await startDownloads(async ({ document, calls, labels, press, report, finish, message, card }) => {
    await press('sheets', 'Install'); report('sheets', 10);
    await press('sheets', 'Cancel');
    assert.deepEqual(calls.filter(([name]) => name === 'cancelProduct'), [['cancelProduct', 'sheets']]);
    assert.equal(card('sheets').querySelector('.app-install-action').disabled, true);
    await finish({ cancelled: true, message: '' });
    assert.deepEqual([labels('sheets'), message('sheets'), card('sheets').querySelector('.app-download')], [['Install'], '', null]);
    assert.equal(document.activeElement, card('sheets').querySelector('.app-install-action'));
  });
});

test('a download that fails says why and offers Try again', async () => {
  await startDownloads(async ({ calls, card, labels, press, report, finish, message }) => {
    for (const [reason, words] of [['stopped', /^The download stopped\. Nothing was installed\.$/], ['offline', /could not reach the internet.*still work/], ['refused', /could not confirm that this download is safe/], ['noSpace', /not enough free space.*Nothing was installed/]]) {
      await press('sheets', labels('sheets')[0]);
      if (reason === 'stopped') report('sheets', 30);
      await finish({ opened: false, reason, message: 'x' });
      assert.deepEqual(labels('sheets'), ['Try again'], reason);
      assert.match(message('sheets'), words);
      assert.equal(card('sheets').querySelector('p.app-card-message').classList.contains('alert'), true);
    }
    assert.equal(calls.filter(([name]) => name === 'getProduct').length, 4);
  });
});

test('a second app waits for its turn, and every card keeps its own state', async () => {
  const opened = { opened: true, reason: 'installerOpen', message: 'x' };
  await startDownloads(async ({ calls, card, labels, press, report, reportWaiting, finish, message, bar }) => {
    await press('sheets', 'Install'); report('sheets', 30);
    await press('database', 'Install'); reportWaiting('database');
    await press('lists', 'Install'); reportWaiting('lists');
    for (const id of ['database', 'lists']) {
      assert.deepEqual([labels(id), message(id), bar(id)], [['Cancel'], 'Waiting for its turn', null]);
      assert.equal(card(id).children.length, 4, 'the parts of the cards must stay in line');
    }
    assert.deepEqual(labels('sheets'), ['Cancel']);
    report('sheets', 31);
    assert.equal(bar('sheets').getAttribute('aria-valuenow'), '31');

    await press('database', 'Cancel');
    assert.deepEqual(calls.filter(([name]) => name === 'cancelProduct'), [['cancelProduct', 'database']]);
    await finish({ cancelled: true, message: '' }, 'database');
    assert.deepEqual([labels('database'), message('database')], [['Install'], '']);
    assert.deepEqual([labels('sheets'), labels('lists')], [['Cancel'], ['Cancel']]);

    await finish({ ready: true, version: '0.1.0', message: '' }, 'sheets');
    report('lists', 5);
    assert.deepEqual([labels('sheets'), message('sheets')], [['Open installer'], 'Checked and ready']);
    assert.equal(bar('lists').getAttribute('aria-valuenow'), '5');
    await press('sheets', 'Open installer');
    assert.equal(message('sheets'), 'The installer is open. Follow its steps to finish.');
    assert.equal(bar('lists').getAttribute('aria-valuenow'), '5');
    await finish({ opened: false, reason: 'stopped', message: 'x' }, 'lists');
    await press('database', 'Install');
    assert.deepEqual([labels('lists'), message('lists')], [['Try again'], 'The download stopped. Nothing was installed.'], 'another app does not hide why this one stopped');
  }, { openInstaller: opened });
});

test('a download whose turn comes does not take the person to another page or move the keyboard', async () => {
  await startDownloads(async ({ document, buttons, press, report, reportWaiting, finish }) => {
    await press('sheets', 'Install'); report('sheets', 30);
    await press('lists', 'Install'); reportWaiting('lists');
    buttons('lists')[0].focus();
    await finish({ ready: true, version: '0.1.0', message: '' }, 'sheets');
    assert.equal(document.activeElement, buttons('lists')[0], 'the keyboard stays on the card in use');
    document.getElementById('files-nav').click();
    report('lists', 1);
    assert.equal(document.getElementById('files-nav').getAttribute('aria-current'), 'page');
  });
});

test('an update from the bell shows its progress on the card, and the app can still be opened', async () => {
  await startDownloads(async ({ document, labels, report, finish, settle }) => {
    [...document.querySelectorAll('#notification-toast button')].find(button => button.textContent === 'Update Pages').click();
    await settle();
    document.getElementById('files-nav')?.click();
    report('pages', 5);
    assert.equal(document.getElementById('notification-panel').hidden, true);
    assert.deepEqual(labels('pages'), ['Open', 'Cancel']);
    await finish({ ready: true, version: '0.2.0', message: '' });
    assert.deepEqual(labels('pages'), ['Open', 'Open installer']);
    assert.equal(document.querySelectorAll('[data-app-id="pages"] .primary').length, 1, 'one main button');
  }, { findUpdates: { suite: null, products: { pages: '0.2.0' }, failed: 0 } });
});

test('an installer that will not open says so, without a tick', async () => {
  await startDownloads(async ({ card, labels, press, report, finish, message }) => {
    await press('sheets', 'Install'); report('sheets', 100);
    await finish({ ready: true, version: '0.1.0', message: '' });
    await press('sheets', 'Open installer');
    assert.deepEqual([labels('sheets'), message('sheets')], [['Try again'], 'The download stopped. Nothing was installed.']);
    assert.equal(card('sheets').querySelector('.app-download'), null);
  }, { openInstaller: { opened: false, reason: 'stopped', message: 'x' } });
});
