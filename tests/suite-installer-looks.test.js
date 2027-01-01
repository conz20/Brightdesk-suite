'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { build, desktopName } = require('../package.json');
const layout = require('../installer/mac-window/layout');

const root = path.join(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');

test('the macOS install window shows the Suite, an Applications folder and a picture of the right size', () => {
  const { background, iconSize, contents, license } = build.dmg;
  assert.equal(license, 'TERMS_AND_CONDITIONS.txt');
  assert.equal(iconSize, layout.iconSize);
  assert.deepEqual(contents, [{ ...layout.program }, { ...layout.applications, type: 'link', path: '/Applications' }]);
  for (const [name, scale] of [[background, 1], [background.replace('.png', '@2x.png'), 2]]) {
    const png = fs.readFileSync(path.join(root, name));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [layout.width * scale, layout.height * scale], name);
  }
});

test('the install window takes its colours from the real Suite icon', () => {
  assert.equal(layout.productName, build.productName);
  assert.match(read(layout.icon), /<title id="title">Brightdesk Office Suite<\/title>/);
});

test('Linux software centres get details that belong to the installed menu entry', () => {
  const details = read('installer/linux/org.brightdesk.suite.metainfo.xml');
  assert.equal(desktopName, `${build.appId}.desktop`);
  assert.equal(build.linux.syncDesktopName, true);
  assert.ok(details.includes(`<id>${build.appId}</id>`));
  assert.ok(details.includes(`<launchable type="desktop-id">${desktopName}</launchable>`));
  const [from, to] = build.deb.fpm[0].split('=');
  assert.ok(fs.existsSync(path.join(root, from)), from);
  assert.equal(to, `/usr/share/metainfo/${build.appId}.metainfo.xml`);
});
