const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('renderer exposes language selection and catalogue installation only', () => {
  const html = read('src/index.html');
  const app = read('src/app.js');
  const preload = read('src/preload.js');
  const main = read('src/main.js');
  assert.match(html, /id="display-language"/);
  assert.match(html, /id="proofing-language"/);
  assert.match(html, /id="proofing-dictionary"/);
  assert.match(app, /installCatalogueDictionary\(item\.id\)/);
  for (const forbidden of ['import-language-pack', 'import-spelling-dictionary']) assert.doesNotMatch(html, new RegExp(forbidden));
  for (const forbidden of ['importLanguagePack', 'removeLanguagePack', 'importDictionary', 'removeDictionary']) assert.doesNotMatch(preload, new RegExp(forbidden));
  for (const forbidden of ["ipcMain.handle('languages:import'", "ipcMain.handle('languages:remove'", "ipcMain.handle('dictionaries:import'", "ipcMain.handle('dictionaries:remove'"]) assert.doesNotMatch(main, new RegExp(forbidden.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
});

test('dictionary centre clearly describes immutable dictionary and licence records', () => {
  const html = read('src/index.html');
  assert.match(html, /licences, source details and author credits cannot be edited, replaced or removed/);
});


test('suite setup uses the versioned migration policy; individual builds lock to one product', () => {
  const html = read('src/index.html');
  const app = read('src/app.js');
  assert.match(html, /app-setup-policy\.js/);
  assert.match(app, /const \{[^}]*resolveAppSetup[^}]*\} = window\.BrightdeskAppSetupPolicy/);
  assert.match(app, /resolveAppSetup\(appSetup, launchAppId, installableCatalog\.map\(item => item\.id\), window\.brightdesk\.suiteLaunchedProduct\)/);
  assert.match(app, /state\.installedApps = resolvedSetup\.installedApps/);
  assert.match(app, /state\.setupComplete = resolvedSetup\.setupComplete/);
  assert.match(app, /if \(launchAppId\) \{ state\.app = launchAppId; state\.view = 'workspace'; \}/);
  assert.match(app, /launchAppId && app !== launchAppId/);
});

test('Windows installer displays the Brightdesk licence and offers a normal setup flow', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.build.nsis.oneClick, false);
  assert.equal(pkg.build.nsis.license, 'TERMS_AND_CONDITIONS.txt');
  assert.equal(pkg.build.pkg.license, 'TERMS_AND_CONDITIONS.txt');
  assert.ok(pkg.build.mac.target.includes('pkg'));
  assert.equal(pkg.build.nsis.createDesktopShortcut, true);
  assert.equal(pkg.build.nsis.createStartMenuShortcut, true);
});

test('release workflow has working source, build and publish permission boundaries', () => {
  const workflow = read('.github/workflows/build-release.yml');
  const matrix = read('src/release/build-matrix.js');
  const packageJson = JSON.parse(read('package.json'));
  assert.match(workflow, /node-version: 24\.22\.3/);
  assert.match(workflow, /run: npm ci --no-audit --no-fund/);
  assert.match(workflow, /npm run verify:licenses/);
  assert.match(workflow, /npm run release:preflight/);
  assert.match(workflow, /BRIGHTDESK_APP_PRIVATE_KEY/);
  assert.match(workflow, /permission-contents: read/);
  assert.match(workflow, /BRIGHTDESK_BUILD_SCRIPT/);
  assert.match(workflow, /npm run "\$BRIGHTDESK_VERIFY_SCRIPT"/);
  assert.match(matrix, /dist:product:/);
  assert.match(matrix, /dist:desktop:/);
  for (const key of ['release:verify:win', 'release:verify:mac', 'release:verify:linux']) {
    assert.equal(typeof packageJson.scripts[key], 'string');
  }
  const publish = workflow.slice(workflow.indexOf('  publish-release:'), workflow.indexOf('  verify-public-release:'));
  assert.match(publish, /actions: read/);
  assert.match(publish, /contents: write/);
  assert.match(workflow, /github.actor == 'conz20'/);
  assert.doesNotMatch(workflow, /CSC_LINK|APPLE_APP_SPECIFIC_PASSWORD|WIN_CSC_LINK/);
});
