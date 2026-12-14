'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { JSDOM } = require('jsdom');
const todo = require('../src/todo-service');
const lists = require('../src/lists-service');
const forms = require('../src/forms-service');
const planner = require('../src/planner-service');
const database = require('../src/database-service');
const workspace = require('../src/workspace-service');
const { seedRendererStorage, waitForProductWorkspace, waitForSuiteHome, waitForSuiteScreen, assertScreenshotSize } = require('../src/screenshot-capture');
const { SCREENSHOT_TARGETS } = require('../src/screenshot-evidence');


test('screenshot capture enforces the approved 1600 by 900 reference size', () => {
  assert.deepEqual(assertScreenshotSize({ width: 1600, height: 900 }, 'Suite Home'), { width: 1600, height: 900 });
  assert.throws(() => assertScreenshotSize({ width: 1024, height: 653 }, 'Suite Home'), /1600 × 900/);
  assert.throws(() => assertScreenshotSize({ width: 1599, height: 900 }, 'Suite Home'), /1600 × 900/);
  assert.throws(() => assertScreenshotSize({ width: 1600, height: 899 }, 'Suite Home'), /1600 × 900/);
});


test('Suite Home capture requires ten visible cards in the approved five-column layout', async () => {
  const dom = new JSDOM('<body class="suite-home suite-navigation"><aside class="sidebar" style="width:238px"></aside><main class="main" style="padding-top:56px"><header class="topbar"><h1 style="font-size:34px">Your apps</h1></header><section id="app-manager" class="home-view"><button id="home-nav" class="active"></button><div id="app-manager-grid"></div></section></main></body>', {
    url: 'https://brightdesk.local',
    runScripts: 'outside-only'
  });
  try {
    const { window } = dom;
    Object.defineProperty(window, 'innerWidth', { value: 1600 });
    Object.defineProperty(window, 'innerHeight', { value: 900 });
    window.document.title = 'Brightdesk Office Suite';
    const grid = window.document.querySelector('#app-manager-grid');
    for (let index = 0; index < 10; index += 1) {
      const card = window.document.createElement('article');
      const column = index % 5;
      const row = Math.floor(index / 5);
      card.getBoundingClientRect = () => ({
        left: 270 + column * 256,
        right: 510 + column * 256,
        top: 292 + row * 258,
        bottom: 532 + row * 258,
        width: 240,
        height: 240
      });
      grid.appendChild(card);
    }
    const getComputedStyle = window.getComputedStyle.bind(window);
    window.getComputedStyle = element => element === grid
      ? { gridTemplateColumns: '240px 240px 240px 240px 240px' }
      : getComputedStyle(element);
    const result = await window.eval('(' + waitForSuiteHome.toString() + ')()');
    assert.equal(result.title, 'Brightdesk Office Suite');
    assert.equal(result.productCards, 10);
    assert.equal(result.columns, 5);
    assert.equal(result.allCardsVisible, true);
    assert.equal(result.homeShellReady, true);
  } finally {
    dom.window.close();
  }
});


test('product screenshot waits for the correct app title and sample document content', async () => {
  const dom = new JSDOM('<!doctype html><html><body><h1 id="app-title">Your apps</h1><input id="doc-title" value="Untitled document"><main id="workspace"><div id="editor"></div></main></body></html>', {
    url: 'https://brightdesk.local',
    runScripts: 'outside-only'
  });
  try {
    const { window } = dom;
    window.brightdesk = { launchAppId: 'pages', suiteLaunchedProduct: true };
    const readiness = { appTitle: 'Brightdesk Pages', documentTitle: 'Project brief', sampleText: 'Website launch brief' };
    const promise = window.eval('(' + waitForProductWorkspace.toString() + ')(' + JSON.stringify('pages') + ', ' + JSON.stringify('#editor') + ', ' + JSON.stringify(readiness) + ', 1000)');
    window.setTimeout(() => {
      window.document.querySelector('#app-title').textContent = 'Brightdesk Pages';
      window.document.querySelector('#doc-title').value = 'Project brief';
      window.document.querySelector('#editor').textContent = 'Website launch brief';
    }, 40);
    const result = await promise;
    assert.equal(result.appId, 'pages');
    assert.equal(result.appTitle, 'Brightdesk Pages');
    assert.equal(result.documentTitle, 'Project brief');
    assert.equal(result.sampleContentVerified, true);
  } finally {
    dom.window.close();
  }
});

test('renderer seed creates fictional local records for all ten approved products', () => {
  const dom = new JSDOM('<main id="app-manager" hidden><div id="app-manager-grid"></div></main><button id="home-nav"></button>', { url: 'https://brightdesk.local', runScripts: 'outside-only' });
  try {
    Object.assign(dom.window, {
      BrightdeskAppCatalog: ['pages','sheets','slides','notes','database','forms','lists','planner','todo','loop'].map(id => ({ id })),
      BrightdeskTodoService: todo,
      BrightdeskListsService: lists,
      BrightdeskFormsService: forms,
      BrightdeskPlannerService: planner,
      BrightdeskDatabaseService: database,
      BrightdeskWorkspaceService: workspace
    });
    const result = dom.window.eval('(' + seedRendererStorage.toString() + ')()');
    const setup = JSON.parse(dom.window.localStorage.getItem('brightdesk-app-setup-v1'));
    const docs = JSON.parse(dom.window.localStorage.getItem('brightdesk-docs-v3'));
    assert.equal(result.installedApps, 10);
    assert.deepEqual(setup.installedApps, ['pages','sheets','slides','notes','database','forms','lists','planner','todo','loop']);
    assert.equal(docs.pages.title, 'Project brief');
    assert.equal(docs.todo.tasks.length, 3);
    assert.equal(docs.todo.tasks.filter(item => item.myDay).length, 2);
    assert.equal(docs.lists.lists[0].items.length, 2);
    assert.equal(JSON.parse(dom.window.localStorage.getItem('brightdesk-forms-v1'))[0].responses.length, 1);
    assert.equal(JSON.parse(dom.window.localStorage.getItem('brightdesk-planner-v1'))[0].tasks.length, 2);
    const seededDatabase = JSON.parse(dom.window.localStorage.getItem('brightdesk-database-v1'));
    const projectTable = seededDatabase.tables.find(table => table.id === 'capture-projects');
    assert.equal(projectTable.rows.length, 2);
    assert.deepEqual(projectTable.rows.map(row => row.values['capture-project']), ['Help refresh', 'Release notes']);
    assert.deepEqual(projectTable.rows.map(row => row.values['capture-status']), ['In progress', 'Not started']);
    assert.deepEqual(projectTable.rows.map(row => row.values['capture-owner']), ['Sample owner', 'Sample owner']);
    assert.equal(JSON.parse(dom.window.localStorage.getItem('brightdesk-workspaces-v1'))[0].pages[0].blocks.length, 5);
  } finally {
    dom.window.close();
  }
});

test('product capture waits for its dedicated Suite-launched product window', async () => {
  const dom = new JSDOM('<main id="workspace"><section id="editor"></section></main>', { url: 'https://brightdesk.local', runScripts: 'outside-only' });
  dom.window.document.title = 'Brightdesk Pages';
  dom.window.brightdesk = { launchAppId: 'pages', suiteLaunchedProduct: true };
  try {
    const state = await dom.window.eval('(' + waitForProductWorkspace.toString() + ')("pages","#editor",100)');
    assert.deepEqual(
      { appId:state.appId, active:state.active, workspaceVisible:state.workspaceVisible, productViewVisible:state.productViewVisible },
      { appId:'pages', active:true, workspaceVisible:true, productViewVisible:true }
    );
  } finally {
    dom.window.close();
  }
});

test('product capture rejects a different product window even when its workspace is visible', async () => {
  const dom = new JSDOM('<main id="workspace"><section id="editor"></section></main>', { url: 'https://brightdesk.local', runScripts: 'outside-only' });
  dom.window.brightdesk = { launchAppId: 'sheets', suiteLaunchedProduct: true };
  try {
    await assert.rejects(
      dom.window.eval('(' + waitForProductWorkspace.toString() + ')("pages","#editor",50)'),
      /pages workspace did not finish rendering/i
    );
  } finally {
    dom.window.close();
  }
});

test('screenshot targets cover seven Suite screens and exactly ten approved products', () => {
  assert.equal(SCREENSHOT_TARGETS.length, 17);
  assert.deepEqual(SCREENSHOT_TARGETS.map(item => item.id), ['suite','suite-apps','suite-files','suite-settings','suite-languages','suite-update-settings','suite-notifications','pages','sheets','decks','notes','database','forms','lists','planner','todo','workspace']);
  assert.equal(SCREENSHOT_TARGETS.find(item => item.id === 'decks').appId, 'slides');
  assert.equal(SCREENSHOT_TARGETS.find(item => item.id === 'workspace').appId, 'loop');
});


test('suite screenshot navigation resets the viewport and captures the correct active navigation', async () => {
  const dom = new JSDOM([
    '<style>body.suite-home .main{padding-top:56px}body.suite-home .topbar h1{font-size:34px}body.suite-navigation .sidebar{width:238px}</style>',
    '<aside class="sidebar"></aside>',
    '<main class="main"><header class="topbar"><h1 id="app-title">Your apps</h1></header></main>',
    '<button id="home-nav"></button>',
    '<button id="app-centre-nav"></button>',
    '<button id="files-nav"></button>',
    '<button id="open-settings"></button>',
    '<button id="open-notifications"></button>',
    '<section id="app-manager" class="home-view"></section>',
    '<section id="settings-manager" hidden></section>',
    '<section id="files-manager" hidden></section>',
    '<section id="language-manager" hidden></section>',
    '<section id="notification-panel" hidden></section>',
    '<section id="update-settings-panel" hidden><button id="close-update-settings"></button></section>',
    '<button id="manage-languages"></button>',
    '<button id="update-settings-button"></button>'
  ].join(''), { url: 'https://brightdesk.local', runScripts: 'outside-only' });
  try {
    const doc = dom.window.document;
    const manager = doc.querySelector('#app-manager');
    const settingsManager = doc.querySelector('#settings-manager');
    const screens = ['#app-manager', '#settings-manager', '#files-manager', '#language-manager', '#notification-panel'];
    const activate = (selector, view) => {
      for (const screen of screens) doc.querySelector(screen).hidden = screen !== selector;
      if (selector === '#app-manager') manager.classList.toggle('home-view', view === 'home');
      settingsManager.hidden = selector !== '#settings-manager';
      doc.body.classList.toggle('suite-home', view === 'home' || view === 'notifications');
      doc.body.classList.add('suite-navigation');
      const activeId = view === 'home' || view === 'notifications' ? 'home-nav'
        : view === 'apps' ? 'app-centre-nav'
        : view === 'files' ? 'files-nav' : null;
      for (const id of ['home-nav', 'app-centre-nav', 'files-nav']) {
        const button = doc.querySelector('#' + id);
        const active = id === activeId;
        button.classList.toggle('active', active);
        button.setAttribute('aria-current', active ? 'page' : 'false');
      }
    };
    doc.querySelector('#home-nav').addEventListener('click', () => activate('#app-manager', 'home'));
    doc.querySelector('#app-centre-nav').addEventListener('click', () => activate('#app-manager', 'apps'));
    doc.querySelector('#files-nav').addEventListener('click', () => activate('#files-manager', 'files'));
    doc.querySelector('#open-settings').addEventListener('click', () => activate('#settings-manager', 'settings'));
    doc.querySelector('#manage-languages').addEventListener('click', () => activate('#language-manager', 'languages'));
    doc.querySelector('#update-settings-button').addEventListener('click', () => {
      settingsManager.hidden = false;
      manager.hidden = true;
      const panel = doc.querySelector('#update-settings-panel');
      panel.hidden = false;
      panel.scrollIntoView = options => { panel.dataset.scrollBlock = options.block; };
      panel.dataset.sectionsReady = 'true';
      doc.defaultView.setTimeout(() => { panel.dataset.settingsLoaded = 'true'; }, 20);
    });
    doc.querySelector('#close-update-settings').addEventListener('click', () => { doc.querySelector('#update-settings-panel').hidden = true; });
    doc.querySelector('#open-notifications').addEventListener('click', () => {
      const panel = doc.querySelector('#notification-panel');
      panel.hidden = !panel.hidden;
    });

    for (const [view, selector] of [
      ['home', '#app-manager'],
      ['apps', '#app-manager'],
      ['files', '#files-manager'],
      ['settings', '#settings-manager'],
      ['languages', '#language-manager'],
      ['update-settings', '#update-settings-panel'],
      ['notifications', '#notification-panel']
    ]) {
      (doc.scrollingElement || doc.documentElement).scrollTop = 420;
      const result = await dom.window.eval('(' + waitForSuiteScreen.toString() + ')(' + JSON.stringify(view) + ',' + JSON.stringify(selector) + ',200)');
      assert.equal(result.active, true, view + ' must be visible before screenshot capture');
      assert.equal(result.navigationSelected, true, view + ' must have exactly the expected active navigation item');
      if (view === 'home' || view === 'notifications') assert.equal(result.homeShellReady, true, view + ' must preserve the approved Home shell');
      assert.equal(doc.querySelector(selector).hidden, false, view + ' must not remain hidden');
      if (view !== 'update-settings') {
        assert.equal((doc.scrollingElement || doc.documentElement).scrollTop, 0, view + ' must start at the top of the page');
      }
      if (view === 'settings') {
        assert.equal(doc.querySelectorAll('.nav.active').length, 0, 'Settings is a top-right destination, not a fourth sidebar item');
        assert.equal(manager.hidden, true, 'Settings must not reuse the Apps manager');
      }
      if (view === 'languages') {
        for (const id of ['home-nav', 'app-centre-nav', 'files-nav']) {
          assert.equal(doc.querySelector('#' + id).hidden, false, 'Languages must retain Suite Home, Apps and Files navigation');
        }
      }
      if (view === 'update-settings') {
        assert.equal(doc.querySelector(selector).dataset.sectionsReady, 'true', 'Update Settings must finish rendering its sections before capture');
        assert.equal(doc.querySelector(selector).dataset.settingsLoaded, 'true', 'Update Settings preferences must finish loading before capture');
        assert.equal(doc.querySelector(selector).dataset.scrollBlock, 'start', 'Update Settings panel must align to the top of the screenshot viewport');
      }
      if (view === 'notifications') {
        assert.equal(doc.querySelector('#home-nav').getAttribute('aria-current'), 'page', 'Notifications should open from Suite Home');
        const repeated = await dom.window.eval('(' + waitForSuiteScreen.toString() + ')(' + JSON.stringify(view) + ',' + JSON.stringify(selector) + ',200)');
        assert.equal(repeated.active, true, 'Notifications capture navigation must be repeatable');
      }
    }
  } finally {
    dom.window.close();
  }
});
