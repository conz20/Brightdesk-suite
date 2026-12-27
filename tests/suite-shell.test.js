'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const css = read('src/suite-shell.css');
const catalog = require('../src/app-catalog');

const luminance = hex => [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16) / 255)
  .map(value => value <= .03928 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4)
  .reduce((sum, value, index) => sum + value * [.2126, .7152, .0722][index], 0);
function contrast(left, right) {
  const [high, low] = [luminance(left), luminance(right)].sort((a, b) => b - a);
  return (high + .05) / (low + .05);
}
function colours(block) {
  return Object.fromEntries([...block.matchAll(/--shell-([a-z-]+): (#[0-9a-f]{6});/g)].map(([, name, value]) => [name, value]));
}
const lightBlock = css.slice(css.indexOf('body.suite-navigation {'), css.indexOf('@media (prefers-color-scheme: dark)'));
const darkBlock = css.slice(css.indexOf('@media (prefers-color-scheme: dark)'), css.indexOf('/* ---------- Side bar'));

test('every product card has the one colour that the visual standard gives its logo and window', () => {
  const standard = read('docs/BRIGHTDESK_VISUAL_STANDARD.md');
  const table = standard.slice(standard.indexOf('### One colour for the logo and the window'));
  for (const { id, name } of catalog) {
    const short = name.replace('Brightdesk ', '');
    const wanted = new RegExp(`\\| ${short} \\| \`(#[0-9A-F]{6})\` \\|`).exec(table)[1].toLowerCase();
    const used = new RegExp(`\\[data-app-id="${id}"\\] \\{ --app-card-accent: (#[0-9a-f]{6})`).exec(css)[1];
    assert.equal(used, wanted, name);
    assert.ok(contrast(used, '#ffffff') >= 4.5, `white words on ${name}`);
  }
});

test('words are easy to read in light and in dark', () => {
  const light = colours(lightBlock);
  const modes = { light, dark: { ...light, ...colours(darkBlock) } };
  for (const [mode, shades] of Object.entries(modes)) {
    for (const words of ['ink', 'text', 'quiet', 'accent-ink']) {
      for (const behind of ['canvas', 'surface', 'raised', 'hover', 'selected']) {
        if (behind === 'selected' && words !== 'accent-ink') continue;
        assert.ok(contrast(shades[words], shades[behind]) >= 4.5, `${mode}: ${words} on ${behind}`);
      }
    }
    for (const [words, behind] of [['good', 'good-tint'], ['chip-ink', 'chip'], ['alert', 'canvas']]) {
      assert.ok(contrast(shades[words], shades[behind]) >= 4.5, `${mode}: ${words} on ${behind}`);
    }
  }
});

test('the finish only reaches the Suite itself, and loads after the older styles', () => {
  const html = read('src/index.html');
  assert.ok(html.indexOf('href="styles.css"') < html.indexOf('href="suite-shell.css"'));
  const selectors = css.replace(/\/\*[\s\S]*?\*\//g, '').match(/[^{};]+(?=\{)/g).map(text => text.trim()).filter(text => text && !text.startsWith('@'));
  assert.deepEqual(selectors.filter(text => !/suite-navigation|^\.appearance-/.test(text)), []);
});

test('each picture in the README and the Suite guide exists and is safe to show', () => {
  const find = (file) => [...read(file).matchAll(/src="(?:\.\.\/)?(assets\/product-experience\/[^"]+\.svg)"/g)].map(match => match[1]);
  assert.deepEqual(find('README.md'), ['assets/product-experience/brightdesk-ten-apps.svg', 'assets/product-experience/brightdesk-home.svg']);
  assert.equal(find('docs/SUITE-GUIDE.md').length, 6);
  for (const file of new Set([...find('README.md'), ...find('docs/SUITE-GUIDE.md')])) {
    const svg = read(file);
    assert.match(svg, /<title id="title">[^<]+<\/title>\n<desc id="desc">[^<]+<\/desc>/, file);
    assert.doesNotMatch(svg, /<script|<foreignObject|href="https?:|\son[a-z]+=/i, file);
  }
});
