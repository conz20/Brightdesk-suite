'use strict';

// Presses every shortcut in the README table in the real page, as a Mac, a Windows and a Linux computer.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { JSDOM, VirtualConsole } = require('jsdom');

const root = path.join(__dirname, '..');
const PAGE = path.join(root, 'src', 'index.html');
const section = fs.readFileSync(path.join(root, 'README.md'), 'utf8').split('### Keyboard\n')[1].split('\n### ')[0];
const rows = section.split('\n').filter(line => line.startsWith('|')).map(line => line.split('|').slice(1, -1).map(cell => cell.trim()));
const BUTTONS = { 'Go to Home': 'home-nav', 'Go to Apps': 'app-centre-nav', 'Go to Files': 'files-nav', 'Open Settings': 'open-settings' };
const SYSTEMS = { Mac: 'darwin', Windows: 'win32', Linux: 'linux' };

async function openPage(platform) {
  const dom = await JSDOM.fromFile(PAGE, {
    url: pathToFileURL(PAGE).href,
    runScripts: 'dangerously',
    resources: 'usable',
    virtualConsole: new VirtualConsole(),
    beforeParse(window) {
      window.structuredClone = structuredClone;
      const stored = new Map();
      Object.defineProperty(window, 'localStorage', { value: {
        getItem: key => stored.get(String(key)) ?? null,
        setItem: (key, value) => { stored.set(String(key), String(value)); },
        removeItem: key => { stored.delete(String(key)); }
      } });
      const replies = { getVersion: '0.1.0', listLanguagePacks: { available: [], installed: [], spellCheckerLanguages: [] }, listDictionaries: [], listDictionaryCatalogue: [], listProducts: {}, getUpdateSettings: { mode: 'manual' }, findUpdates: { suite: null, products: {}, failed: 0 } };
      window.brightdesk = new Proxy({ launchAppId: null, platform }, {
        get: (target, key) => key in target ? target[key]
          : String(key).startsWith('on') ? () => () => {}
            : () => Promise.resolve(replies[key] ?? null)
      });
    }
  });
  if (dom.window.document.readyState !== 'complete') await new Promise(resolve => dom.window.addEventListener('load', resolve, { once: true }));
  await new Promise(resolve => setTimeout(resolve, 50));
  return dom;
}

test('the README lists the shortcuts for Mac, Windows and Linux, with no empty cells', () => {
  assert.deepEqual(rows[0], ['What it does', 'Mac', 'Windows', 'Linux']);
  for (const row of rows) assert.ok(row.length === 4 && row.every(Boolean), row.join(' | '));
  for (const name of Object.keys(BUTTONS)) assert.equal(rows.filter(row => row[0] === name).length, 1, name);
});

for (const [system, platform] of Object.entries(SYSTEMS)) {
  test(`every page shortcut in the README works on ${system}, and the other system's key does nothing`, async () => {
    const dom = await openPage(platform);
    try {
      const { document, KeyboardEvent } = dom.window;
      const pressed = [];
      for (const id of Object.values(BUTTONS)) document.getElementById(id).addEventListener('click', () => pressed.push(id));
      const column = rows[0].indexOf(system);
      for (const [name, id] of Object.entries(BUTTONS)) {
        const [, modifier, key] = /^(Cmd|Ctrl)\+(\S)/.exec(rows.find(row => row[0] === name)[column]);
        const press = held => document.dispatchEvent(new KeyboardEvent('keydown', { key, metaKey: held === 'Cmd', ctrlKey: held === 'Ctrl', bubbles: true, cancelable: true }));
        pressed.length = 0;
        press(modifier === 'Cmd' ? 'Ctrl' : 'Cmd');
        assert.deepEqual(pressed, [], `${name}: the wrong key`);
        press(modifier);
        assert.deepEqual(pressed, [id], name);
      }
    } finally {
      dom.window.close();
    }
  });
}
