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
async function startSuite(launchAppId) {
  const problems = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', error => problems.push(error.detail?.message || error.message));
  virtualConsole.on('error', (...values) => problems.push(values.map(String).join(' ')));
  const replies = {
    getVersion: '1.0.0',
    listLanguagePacks: { available: [], installed: [], spellCheckerLanguages: [] },
    listDictionaries: [],
    listDictionaryCatalogue: [],
    listProducts: Object.fromEntries(Object.keys(PRODUCT_WORKSPACES).map(id => [id, { installed: ['pages', 'notes'].includes(id), version: ['pages', 'notes'].includes(id) ? '0.1.0' : null, running: id === 'notes' }])),
    getUpdateSettings: { mode: 'manual' },
    findUpdates: { suite: '0.3.0', products: { pages: '0.2.0' }, failed: 0 },
    getProduct: { opened: false, message: 'Brightdesk Sheets has not been released yet, so there is nothing to download.' }
  };
  const dom = await JSDOM.fromFile(PAGE, {
    url: pathToFileURL(PAGE).href,
    runScripts: 'dangerously',
    resources: 'usable',
    virtualConsole,
    beforeParse(window) {
      window.structuredClone = structuredClone;
      // jsdom offers no localStorage for file: pages; Electron does.
      const stored = new Map();
      Object.defineProperty(window, 'localStorage', { value: {
        getItem: key => stored.get(String(key)) ?? null,
        setItem: (key, value) => { stored.set(String(key), String(value)); },
        removeItem: key => { stored.delete(String(key)); }
      } });
      window.brightdesk = new Proxy({ launchAppId }, {
        get: (target, key) => key in target ? target[key]
          : String(key).startsWith('on') ? () => () => {}
            : () => Promise.resolve(replies[key] ?? null)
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

test('opening the Suite gives one notice about updates for the Suite and the apps', async () => {
  const { dom } = await startSuite(null);
  try {
    const { document } = dom.window;
    await new Promise(resolve => setTimeout(resolve, 50));
    assert.equal(document.getElementById('notification-toast').hidden, false);
    assert.equal(document.getElementById('notification-count').textContent, '1');
    document.getElementById('open-notifications').click();
    assert.equal(document.querySelector('input[name="update-mode"]:checked').value, 'manual');
    const notices = [...document.querySelectorAll('.notification-item')];
    assert.equal(notices.length, 1);
    assert.equal(notices[0].querySelector('b').textContent, 'Updates for the Suite and your apps');
    assert.match(notices[0].querySelector('p').textContent, /^Brightdesk Office Suite 0\.3\.0, .*Pages 0\.2\.0$/);
    assert.deepEqual([...notices[0].querySelectorAll('button')].map(button => button.textContent), ['Update Suite', 'See apps']);
    document.getElementById('update-check-now').click();
    await new Promise(resolve => setTimeout(resolve, 50));
    assert.equal(document.querySelectorAll('.notification-item').length, 1, 'checking again must not repeat the same notice');
    document.querySelectorAll('.notification-update-actions button')[1].click();
    assert.equal(document.getElementById('notification-panel').hidden, true);
    assert.equal(document.querySelectorAll('.app-card').length, 2);
  } finally {
    dom.window.close();
  }
});
