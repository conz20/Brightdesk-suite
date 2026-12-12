'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const catalog = require('../src/app-catalog');

test('app catalogue shows all ten first-release apps and identifies the complete implemented suite', () => {
  assert.deepEqual(catalog.slice(0, 4).map(app => app.id), ['pages', 'sheets', 'slides', 'notes']);
  assert.deepEqual(catalog.slice(0, 4).map(app => app.name), ['Brightdesk Pages', 'Brightdesk Sheets', 'Brightdesk Decks', 'Brightdesk Notes']);
  assert.equal(catalog.length, 10);
  assert.deepEqual(catalog.filter(app => app.availability === 'available').map(app => app.id), ['pages','sheets','slides','notes','database','forms','lists','planner','todo','loop']);
  assert.deepEqual(catalog.filter(app => app.availability === 'planned').map(app => app.id), []);
});

test('every app has a unique id, release version and user-facing details', () => {
  const ids = catalog.map(app => app.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const app of catalog) {
    assert.match(app.moduleVersion, /^\d+\.\d+\.\d+$/);
    assert.ok(app.name && app.subtitle && app.description && app.iconAsset);
    assert.equal(Object.hasOwn(app, 'icon'), false, 'Text glyph icon placeholders are not permitted');
  }
});


test('Electron package entry points to the real integrated main process', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const root = path.join(__dirname, '..');
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  assert.equal(pkg.main, 'src/main.js');
  assert.ok(fs.existsSync(path.join(root, pkg.main)), 'Electron main entry must exist inside the packaged source tree');
});

test('first release version is consistently 0.1.0 across package, available apps and shell', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const root = path.join(__dirname, '..');
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const html = fs.readFileSync(path.join(root, 'src', 'index.html'), 'utf8');
  assert.equal(pkg.version, '0.1.0');
  for (const app of catalog.filter(item => item.availability === 'available')) assert.equal(app.moduleVersion, pkg.version);
  assert.ok(html.includes('id="version-label">Local-first · Your files stay here</small>'));
  assert.ok(html.includes('id="footer-version">Brightdesk</span>'));
  assert.doesNotMatch(html, /\d+\.\d+\.\d+/);
});

test('the customer-facing release version has one authoritative source across the suite', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const root = path.join(__dirname, '..');
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const lock = JSON.parse(fs.readFileSync(path.join(root, 'package-lock.json'), 'utf8'));
  const html = fs.readFileSync(path.join(root, 'src', 'index.html'), 'utf8');
  const catalogSource = fs.readFileSync(path.join(root, 'src', 'app-catalog.js'), 'utf8');
  const app = fs.readFileSync(path.join(root, 'src', 'app.js'), 'utf8');
  const preload = fs.readFileSync(path.join(root, 'src', 'preload.js'), 'utf8');
  const main = fs.readFileSync(path.join(root, 'src', 'main.js'), 'utf8');
  const versioning = fs.readFileSync(path.join(root, 'docs', 'VERSIONING.md'), 'utf8');
  const workflow = fs.readFileSync(path.join(root, '.github', 'workflows', 'build-release.yml'), 'utf8');

  assert.equal(pkg.version, '0.1.0');
  assert.equal(lock.version, pkg.version);
  assert.equal(lock.packages[''].version, pkg.version);
  assert.ok(catalog.every(item => item.moduleVersion === pkg.version));
  assert.match(catalogSource, /window\.brightdesk\?\.version/);
  assert.match(preload, /ipcRenderer\.sendSync\('app:version-sync'\)/);
  assert.match(main, /ipcMain\.on\('app:version-sync'.*app\.getVersion\(\)/);
  assert.ok(html.includes('id="version-label">Local-first · Your files stay here</small>'));
  assert.ok(html.includes('id="footer-version">Brightdesk</span>'));
  assert.doesNotMatch(html, /\d+\.\d+\.\d+/);
  assert.doesNotMatch(app, /version-label/);
  assert.match(app, /if \(version\) \{ \$\('footer-version'\)\.textContent = `Brightdesk \$\{version\}`; \}/);
  assert.match(versioning, /package\.json.*single source of truth/i);
  assert.match(versioning, /Brightdesk-AI.*no Brightdesk customer release number/i);
  assert.doesNotMatch(workflow, /Brightdesk-0\.1\.0-Installers|default: 'v0\.1\.0'/);
  assert.match(workflow, /Brightdesk-\$\{\{ steps\.release-version\.outputs\.version \}\}-Installers/);
  assert.match(workflow, /tag_name: v\$\{\{ needs\.collect\.outputs\.version \}\}/);
});

test('Brightdesk keeps its own identity and does not claim Microsoft affiliation', () => {
  const fs = require('node:fs');
  const readme = fs.readFileSync(require('node:path').join(__dirname, '..', 'README.md'), 'utf8');
  assert.match(readme, /independent/i);
  assert.match(readme, /not affiliated with Microsoft/i);
});

test('automatic updates stay clearly disabled until a real GitHub owner is configured', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));
  assert.deepEqual(pkg.build.publish, []);
  const main = fs.readFileSync(path.join(__dirname, '..', 'src', 'main.js'), 'utf8');
  assert.match(main, /Automatic updates will be available after the Brightdesk GitHub release repository is configured/);
});

test('workspace navigation is generated from the installed catalogue and respects product visibility settings',()=>{const fs=require('node:fs');const path=require('node:path');const root=path.join(__dirname,'..');const html=fs.readFileSync(path.join(root,'src','index.html'),'utf8');const app=fs.readFileSync(path.join(root,'src','app.js'),'utf8');assert.match(html,/id="dynamic-app-nav"/);assert.match(html,/id="app-centre-nav"/);assert.match(html,/id="home-nav"/);assert.match(html,/id="files-nav"/);assert.doesNotMatch(html,/data-app="(?:pages|sheets|slides|notes)"/);assert.match(app,/getNavigationProducts\(installableCatalog, state\.installedApps, state\.hiddenProducts, launchAppId, window\.brightdesk\.suiteLaunchedProduct\)/);assert.match(app,/\$\('dynamic-app-nav'\)\.hidden = suitePage \|\| languages/);assert.match(app,/\$\('app-centre-nav'\)\.hidden = !suitePage \|\| Boolean\(launchAppId\)/);});

test('catalog is hard-limited to the ten approved Brightdesk apps', () => {
  assert.deepEqual(catalog.map(item => item.id), ['pages','sheets','slides','notes','database','forms','lists','planner','todo','loop']);
  assert.deepEqual(catalog.map(item => item.name), ['Brightdesk Pages','Brightdesk Sheets','Brightdesk Decks','Brightdesk Notes','Brightdesk Database','Brightdesk Forms','Brightdesk Lists','Brightdesk Planner','Brightdesk To Do','Brightdesk Workspace']);
  const forbidden = ['teams','outlook','onedrive','diagrams','stories','video','whiteboard','bookings','sharepoint','powerapps','powerautomate','analytics','projects','viva','places','copilot'];
  for (const id of forbidden) assert.equal(catalog.some(item => item.id === id), false, `forbidden app present: ${id}`);
});

test('the canonical product scope lock matches the executable catalogue', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const scope = fs.readFileSync(path.join(__dirname, '..', 'PRODUCT_SCOPE_LOCK.md'), 'utf8');
  for (const name of catalog.map(item => item.name)) assert.ok(scope.includes(name), `scope lock missing ${name}`);
  for (const excluded of ['Outlook', 'OneDrive', 'Teams']) assert.match(scope, new RegExp(`\\b${excluded}\\b`));
  assert.match(scope, /scope can change only when the user explicitly instructs/i);
});

test('each catalogue app references its own original SVG icon artwork', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const root = path.join(__dirname, '..');
  const expectedIcons = {
    pages: 'pages.svg', sheets: 'sheets.svg', slides: 'decks.svg', notes: 'notes.svg',
    database: 'database.svg', forms: 'forms.svg', lists: 'lists.svg', planner: 'planner.svg',
    todo: 'to-do.svg', loop: 'workspace.svg'
  };
  for (const app of catalog) {
    assert.equal(app.iconAsset, expectedIcons[app.id], `Unexpected icon asset for ${app.id}`);
    assert.ok(fs.existsSync(path.join(root, 'src', 'assets', 'icons', app.iconAsset)));
  }
  const source = fs.readFileSync(path.join(root, 'src', 'app.js'), 'utf8');
  assert.ok(source.includes('return `assets/icons/${item.iconAsset}`'));
});

test('all catalogue modules have independent Brightdesk metadata', () => {
  for (const item of catalog) {
    assert.ok(item.id && item.name && item.description && item.moduleVersion);
    assert.equal(typeof item.microsoftReference, 'string');
  }
});

test('Electron main process accepts every approved standalone app', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const main = fs.readFileSync(path.join(__dirname, '..', 'src', 'main.js'), 'utf8');
  const { PRODUCT_MANIFEST } = require('../src/product-launcher');
  assert.ok(main.includes("const { launchProduct, PRODUCT_MANIFEST } = require('./product-launcher')"));
  assert.ok(main.includes('const supportedApplications = new Set(Object.keys(PRODUCT_MANIFEST));'));
  assert.deepEqual(Object.keys(PRODUCT_MANIFEST), catalog.map(app => app.id));
  for (const [id, name] of [
    ['pages', 'Pages'], ['sheets', 'Sheets'], ['slides', 'Decks'], ['notes', 'Notes'],
    ['database', 'Database'], ['forms', 'Forms'], ['lists', 'Lists'], ['planner', 'Planner'],
    ['todo', 'To Do'], ['loop', 'Workspace']
  ]) assert.equal(PRODUCT_MANIFEST[id].name, name, `missing app title for ${id}`);
});

test('all ten integrated apps are marked installable', () => {
  const available = catalog.filter(item => item.availability === 'available').map(item => item.id);
  assert.deepEqual(available, ['pages', 'sheets', 'slides', 'notes', 'database', 'forms', 'lists', 'planner', 'todo', 'loop']);
  assert.equal(catalog.filter(item => item.availability !== 'available').length, 0);
});

test('standalone app packaging has independent product IDs and all three platform targets', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const root = path.join(__dirname, '..');
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  for (const app of ['pages', 'sheets', 'decks', 'notes']) {
    for (const platform of ['win', 'mac', 'linux']) assert.ok(pkg.scripts[`dist:${app}:${platform}`]);
  }
  const builder = fs.readFileSync(path.join(root, 'electron-builder.app.config.js'), 'utf8');
  assert.match(builder, /org\.brightdesk\.\$\{appId\}/);
  assert.match(builder, /brightdeskAppId: appId/);
  assert.ok(builder.includes("extraMetadata: { name: 'brightdesk-' + appId, brightdeskAppId: appId, productName: 'Brightdesk ' + appName"));
  const configPath = path.join(root, 'electron-builder.app.config.js');
  const previousAppId = process.env.BRIGHTDESK_APP_ID;
  const products = [];
  try {
    for (const [id, name] of [['pages','Pages'],['sheets','Sheets'],['slides','Decks'],['notes','Notes']]) {
      process.env.BRIGHTDESK_APP_ID = id;
      delete require.cache[require.resolve(configPath)];
      const config = require(configPath);
      assert.equal(config.appId, `org.brightdesk.${id}`);
      assert.equal(config.extraMetadata.brightdeskAppId, id);
      assert.equal(config.extraMetadata.productName, `Brightdesk ${name}`);
      assert.ok(config.win.artifactName.includes(name));
      assert.equal(config.directories.output, path.join('release', 'apps', id));
      assert.ok(config.mac.target.includes('pkg'), `${name} mac build must include pkg for installer licence`);
      assert.ok(config.mac.target.includes('dmg'), `${name} mac build must include dmg`);
      assert.ok(config.mac.target.includes('zip'), `${name} mac build must include zip`);
      products.push(config.productName);
    }
  } finally {
    if (previousAppId === undefined) delete process.env.BRIGHTDESK_APP_ID;
    else process.env.BRIGHTDESK_APP_ID = previousAppId;
    delete require.cache[require.resolve(configPath)];
  }
  assert.equal(new Set(products).size, 4);
  const main = fs.readFileSync(path.join(root, 'src', 'main.js'), 'utf8');
  assert.match(main, /--brightdesk-app=/);
  const preload = fs.readFileSync(path.join(root, 'src', 'preload.js'), 'utf8');
  assert.match(preload, /launchAppId/);
  const renderer = fs.readFileSync(path.join(root, 'src', 'app.js'), 'utf8');
  assert.match(renderer, /launchAppId && app !== launchAppId/);
  assert.match(renderer, /This Brightdesk .* installation opens/);
});

test('the standalone build scripts reject unknown app and platform identifiers', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const root = path.join(__dirname, '..');
  const build = fs.readFileSync(path.join(root, 'scripts', 'build-app.js'), 'utf8');
  assert.match(build, /Usage: node scripts\/build-app\.js/);
  assert.match(build, /'pkg'/);
  assert.match(build, /new Set\(\['pages', 'sheets', 'slides', 'notes', 'database', 'forms', 'lists', 'planner', 'todo', 'loop'\]\)/);
  const config = fs.readFileSync(path.join(root, 'electron-builder.app.config.js'), 'utf8');
  assert.match(config, /Set BRIGHTDESK_APP_ID/);
});


test('all first-release product cards use the original icons without concept preview images', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const root = path.join(__dirname, '..');
  for (const app of catalog) {
    const artwork = path.join(root, 'src', 'assets', 'icons', app.iconAsset);
    assert.ok(fs.existsSync(artwork), `missing icon for ${app.name}`);
    assert.ok(/^<\?xml[\s\S]*?\?>\s*<svg\b/.test(fs.readFileSync(artwork, 'utf8').trimStart()), `invalid SVG icon for ${app.name}`);
  }
  const renderer = fs.readFileSync(path.join(root, 'src', 'app.js'), 'utf8');
  assert.ok(renderer.includes('return `assets/icons/${item.iconAsset}`'));
  assert.ok(!renderer.includes('assets/apps/${item.id}.svg'));
  assert.ok(!renderer.includes('app-preview'));
});
test('README presents all ten apps as the integrated first-release lineup', () => {
  const fs = require('node:fs');
  const readme = fs.readFileSync(require('node:path').join(__dirname, '..', 'README.md'), 'utf8');
  for (const app of catalog) assert.ok(readme.includes(app.name), `README missing ${app.name}`);
  assert.match(readme, /ten focused desktop products/i);
  assert.match(readme, /These are the only products in the approved suite/i);
  assert.doesNotMatch(readme, /other six.*not yet working apps/i);
});

test('Suite Open actions launch registered standalone product applications', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const root = path.join(__dirname, '..');
  const main = fs.readFileSync(path.join(root, 'src', 'main.js'), 'utf8');
  const preload = fs.readFileSync(path.join(root, 'src', 'preload.js'), 'utf8');
  const app = fs.readFileSync(path.join(root, 'src', 'app.js'), 'utf8');
  const launcher = fs.readFileSync(path.join(root, 'src', 'product-launcher.js'), 'utf8');
  assert.ok(main.includes("require('./product-launcher')"));
  assert.ok(main.includes('return launchProduct(requestedApplicationId'));
  assert.ok(main.includes("ipcMain.handle('apps:open'"));
  assert.ok(main.includes('app.requestSingleInstanceLock()'));
  assert.ok(main.includes('if (!app.isReady()) return;'));
  assert.ok(main.includes('if (termsAccepted) createWindow();'));
  assert.ok(main.includes('app.setAppUserModelId('));
  assert.ok(launcher.includes("command: 'open'"));
  assert.ok(launcher.includes("command: 'explorer.exe'"));
  assert.ok(launcher.includes("command: 'gio'"));
  assert.equal(main.includes('function openProductWindow(applicationId)'), false);
  assert.ok(preload.includes("ipcRenderer.invoke('apps:open', applicationId)"));
  assert.ok(app.includes('window.brightdesk.openApplication(item.id)'));
  assert.ok(app.includes('getNavigationProducts(installableCatalog, state.installedApps, state.hiddenProducts, launchAppId, window.brightdesk.suiteLaunchedProduct)'));
  assert.match(app, /launchAppId \? btn\.dataset\.app !== launchAppId : installedApp\(btn\.dataset\.app\)/);
  assert.ok(app.includes('catch (error) { alert(error.message'));
  assert.equal(app.includes('setApp(item.id)'), false);
  assert.ok(main.includes("'Brightdesk Office Suite'"));
});

test('each product window saves its own document without overwriting other open products', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const app = fs.readFileSync(path.join(__dirname, '..', 'src', 'app.js'), 'utf8');
  assert.ok(app.includes('brightdesk-doc-${launchAppId}-v1'));
  assert.ok(app.includes('brightdesk-doc-${id}-v1'));
  assert.ok(app.includes("else localStorage.setItem('brightdesk-docs-v3'"));
});

test('the Suite Home artwork and README no longer repeat Suite logo or wordmark branding', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const root = path.join(__dirname, '..');
  const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
  const artwork = fs.readFileSync(path.join(root, 'assets', 'product-experience', 'brightdesk-home.svg'), 'utf8');
  assert.equal((readme.match(/<img src="assets\/brand\/brightdesk-logo\.svg"/g) || []).length, 1);
  assert.match(readme, /## Brightdesk identity[\s\S]*?<img src="assets\/brand\/brightdesk-logo\.svg"/);
  assert.ok(readme.includes('[full Brightdesk logo SVG](assets/brand/brightdesk-logo.svg)'));
  assert.equal(artwork.includes('Brightdesk Office Suite'), false);
  assert.equal(artwork.includes('brightdesk</text>'), false);
  assert.equal(artwork.includes('BRIGHTDESK OFFICE SUITE'), false);
  assert.ok(artwork.includes('Ten original desktop products'));
  const main = fs.readFileSync(path.join(root, 'src', 'main.js'), 'utf8');
  assert.ok(main.includes("'Brightdesk Office Suite'"));
});

test('the shared visual standard requires Microsoft completeness checks and independent app windows', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const standard = fs.readFileSync(path.join(__dirname, '..', 'docs', 'BRIGHTDESK_VISUAL_STANDARD.md'), 'utf8');
  assert.match(standard, /Microsoft.*completeness and usability benchmark/i);
  assert.match(standard, /own top-level application window/i);
  assert.match(standard, /must never silently replace the Suite renderer/i);
});

test('Suite product management labels workspace inclusion instead of implying native installation', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const root = path.join(__dirname, '..');
  const app = fs.readFileSync(path.join(root, 'src', 'app.js'), 'utf8');
  const en = JSON.parse(fs.readFileSync(path.join(root, 'src', 'languages', 'en-AU.json'), 'utf8')).translations;
  assert.doesNotMatch(app, /Available to install/);
  assert.match(app, /canUninstallStandalone/);
  assert.match(app, /Uninstall from device/);
  assert.match(app, /Remove AppImage/);
  assert.ok(app.includes("t(isInstalled ? 'manager.remove' : 'manager.install')"));
  assert.match(app, /t\(isInstalled \? 'manager\.inWorkspace' : 'manager\.notInstalled'\)/);
  assert.equal(en['manager.install'], 'Add to Suite');
  assert.equal(en['manager.remove'], 'Remove from Suite');
  assert.equal(en['manager.installSelected'], 'Add selected apps to Suite');
  assert.match(en['manager.note'], /Brightdesk Suite is permanently free/);
  assert.match(en['manager.note'], /No account, membership, subscription, trial or payment is required/);
});

test('standalone product runtimes share protected language and dictionary resources', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const main = fs.readFileSync(path.join(__dirname, '..', 'src', 'main.js'), 'utf8');
  assert.match(main, /function sharedResourcesDirectory\(\)[\s\S]*?app\.getPath\('appData'\), 'Brightdesk'/);
  assert.match(main, /function ensureSharedResourcesDirectory\([\s\S]*?path\.join\(app\.getPath\('appData'\), 'brightdesk-suite'\)/);
  assert.match(main, /for \(const folder of \['dictionaries', 'language-packs'\]\)/);
  assert.match(main, /new DictionaryService\(sharedResources\)/);
  assert.match(main, /function languagePackDirectory\(\)[\s\S]*?sharedResourcesDirectory\(\), 'language-packs'/);
  assert.match(main, /fsNative\.constants\.COPYFILE_EXCL/);
});

test('all bundled languages promise permanent free use without an account, membership or payment', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const root = path.join(__dirname, '..');
  const requiredPhrases = {
    'en-AU': ['permanently free', 'no account', 'membership', 'subscription', 'trial', 'payment', 'ten apps'],
    'de-DE': ['dauerhaft kostenlos', 'Konto', 'Mitgliedschaft', 'Abonnement', 'Testversion', 'Zahlung', 'zehn Apps'],
    'fr-FR': ['gratuite de façon permanente', 'aucun compte', 'adhésion', 'abonnement', 'essai', 'paiement', 'dix applications'],
    'es-ES': ['gratis de forma permanente', 'no se necesita cuenta', 'membresía', 'suscripción', 'período de prueba', 'pago', 'diez aplicaciones']
  };

  for (const [code, phrases] of Object.entries(requiredPhrases)) {
    const pack = JSON.parse(fs.readFileSync(
      path.join(root, 'src', 'languages', code + '.json'),
      'utf8'
    ));
    const note = pack.translations['manager.note'];
    assert.equal(typeof note, 'string', code + ' must include the free-use explanation');
    for (const phrase of phrases) {
      assert.ok(note.toLowerCase().includes(phrase.toLowerCase()),
        code + ' is missing required wording: ' + phrase);
    }
  }
});

test('public Suite copy clearly states permanent free use without accounts, membership or payment', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const root = path.join(__dirname, '..');
  const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
  const terms = fs.readFileSync(path.join(root, 'TERMS_AND_CONDITIONS.txt'), 'utf8');
  const termsPage = fs.readFileSync(path.join(root, 'src', 'terms.html'), 'utf8');
  const installerWelcome = fs.readFileSync(path.join(root, 'installer', 'mac-welcome.txt'), 'utf8');

  assert.match(readme, /Brightdesk Suite is permanently free/i);
  assert.match(readme, /No account, membership, subscription, trial or payment is required/i);
  assert.match(terms, /No membership, account registration, sign-in or payment is required/i);
  assert.match(terms, /does not require an account, membership or sign-in/i);
  assert.match(termsPage, /No membership, account, payment/i);
  assert.match(installerWelcome, /No membership, account, payment/i);
});

test('README explains how installer completion is checked without overstating success', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const readme = fs.readFileSync(path.join(__dirname, '..', 'README.md'), 'utf8');
  assert.match(readme, /Check installation/);
  assert.match(readme, /stable product version exactly matches the signed package version/i);
  assert.match(readme, /missing, unreadable or different version stays unconfirmed/i);
  assert.match(readme, /simply running the portable file is not described as an installation/i);
});

test('README explains version and native installer-type checks before confirming installation', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const readme = fs.readFileSync(path.join(__dirname, '..', 'README.md'), 'utf8');
  assert.match(readme, /native installation type matches the selected installer/i);
  assert.match(readme, /stable product version exactly matches the signed package version/i);
});

test('removing a product from Suite is clearly not an operating-system uninstall in every bundled language', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const root = path.join(__dirname, '..');
  const app = fs.readFileSync(path.join(root, 'src', 'app.js'), 'utf8');
  const expected = {
    'en-AU': /does not uninstall the desktop application or delete its files or documents/i,
    'de-DE': /Desktop-Anwendung wird dadurch nicht deinstalliert/i,
    'es-ES': /No desinstala la aplicación de escritorio/i,
    'fr-FR': /n’est pas désinstallée/i
  };
  for (const [code, pattern] of Object.entries(expected)) {
    const file = path.join(root, 'src', 'languages', code + '.json');
    const translations = JSON.parse(fs.readFileSync(file, 'utf8')).translations;
    assert.match(translations['manager.removeConfirm'], /\{product\}/);
    assert.match(translations['manager.removeConfirm'], pattern, code + ' must distinguish Suite removal from desktop uninstall');
  }
  assert.match(app, /t\('manager\.removeConfirm'\)/);
  assert.match(app, /\.replace\('\{product\}', t\('apps\.' \+ id\)\)/);
});

