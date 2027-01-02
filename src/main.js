const { app, BrowserWindow, Menu, ipcMain, dialog, nativeTheme, Notification, screen, shell } = require('electron');
const { blockSpellCheckDownloads } = require('./spellcheck-network');
const { setSpellingLanguage } = require('./suite-spelling');
const { connectOwnSpelling, useOwnSpelling } = require('./own-spelling');
const { keepOfficialLanguageCopy } = require('./language-pack-store');
const { keepSavedWorkOnDisk } = require('./storage-durability');

blockSpellCheckDownloads(app);
keepSavedWorkOnDisk(app);
const packageConfig = require('../package.json');
const nativeEngine = require('./rust-engine');
const { assertPackagedVersion, assertMainWindowReady } = require('./startup-smoke');
const runScreenshotCaptureTest = process.env.BRIGHTDESK_SCREENSHOT_CAPTURE_TEST === '1'
  ? require('./screenshot-capture').runScreenshotCaptureTest
  : null;
const path = require('node:path');
const crypto = require('node:crypto');
const fsNative = require('node:fs');
const fs = require('node:fs/promises');

if (process.env.BRIGHTDESK_SCREENSHOT_CAPTURE_TEST === '1') {
  const profileRoot = process.env.BRIGHTDESK_SCREENSHOT_TEST_DATA_DIR;
  if (!profileRoot || !path.isAbsolute(profileRoot)) {
    throw new Error('Screenshot capture requires an absolute disposable profile directory.');
  }
  const userDataPath = path.join(profileRoot, 'user-data');
  const appDataPath = path.join(profileRoot, 'app-data');
  fsNative.mkdirSync(userDataPath, { recursive: true });
  fsNative.mkdirSync(appDataPath, { recursive: true });
  app.setPath('userData', userDataPath);
  app.setPath('appData', appDataPath);
}
const rootFileService = require('./file-service');
const { cleanFileName, ensureExtension } = rootFileService;
const { resolveProductRendererPath } = require('./product-source');
const { requireProductModule, getProductSourceRoot, getProductFileService, getProductSessionPartition, createDesktopInstallerDownload } = require('./product-runtime');
const { createPresentationManager } = require('./presentation-manager');
const { BUILTIN_LANGUAGES, validateLanguagePack, getBuiltinLanguage } = require('./language-service');
const { DictionaryService } = require('./dictionary-service');
const { createVoiceManagerHost } = require('@brightdesk/voice/electron/voice-manager');
const { DEFAULT_UPDATE_SETTINGS, UPDATE_REQUEST_HEADERS, normalizeUpdateSettings, mayUpdateByItself } = require('./update-policy');
const { shouldRequireFirstLaunchTerms } = require('./installer-terms-policy');
const { launchProduct, PRODUCT_MANIFEST } = require('./product-launcher');
const { readRecentWork } = require('./recent-work-store');
const { MIN_SIZE, chooseBounds, normalizeAppearance, readState: readWindowState, writeState: writeWindowState } = require('./window-state');
const { findInstalledProducts, findProductRelease, findRunningProducts, findSuiteRelease, findUpdates, uninstallProduct } = require('./product-manager');
const { createProductDelivery } = require('./product-delivery');
let mainWindow;
let agreementWindow;
let termsAccepted = false;
let autoUpdater;
let downloadedSuiteVersion = null;
const updatePublishingConfigured = Array.isArray(packageConfig.build?.publish) && packageConfig.build.publish.some(item => item?.provider === 'github' && item?.owner && item.owner !== 'YOUR_GITHUB_ACCOUNT');
let updateCheckInProgress = false;
let lastUpdateCheckAt = 0;
let updateCheckTimeout = null;
let updateCheckInterval = null;
let automaticUpdateChecksEnabled = DEFAULT_UPDATE_SETTINGS.mode === 'automatic';
let dictionaryService;
let voiceManagerHost;
let docxPackageStore;
let recoveryService;
let pagesFeatureModules;
let deckFeatureModules;
const productIdByWebContents = new WeakMap();
const speechArmedUntil = new WeakMap();
const speechPermissionSessions = new WeakSet();
const supportedApplications = new Set(Object.keys(PRODUCT_MANIFEST));
const authorizedApplicationWindows = new Set();
const applicationId = packageConfig.brightdeskAppId || null;
if (applicationId && !supportedApplications.has(applicationId)) {
  throw new Error(`Unsupported Brightdesk application: ${applicationId}`);
}
const hasSingleInstanceLock = app.requestSingleInstanceLock();
if (!hasSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const target = mainWindow && !mainWindow.isDestroyed()
      ? mainWindow
      : (agreementWindow && !agreementWindow.isDestroyed() ? agreementWindow : null);
    if (target) {
      if (target.isMinimized()) target.restore();
      target.show();
      target.focus();
      return;
    }
    if (!app.isReady()) return;
    if (termsAccepted) createWindow();
    else createAgreementWindow();
  });
}

const updateSettingsPath = path.join(app.getPath('userData'), 'update-settings.json');
// Switched off while no release key is trusted. See src/product-delivery.js.
const productDelivery = createProductDelivery({ folder: path.join(app.getPath('userData'), 'installers'), stateFile: path.join(app.getPath('userData'), 'accepted-app-list.json') });
const defaultUpdateSettings = DEFAULT_UPDATE_SETTINGS;

async function readUpdateSettings() {
  try {
    const raw = await fs.readFile(updateSettingsPath, 'utf8');
    const parsed = JSON.parse(raw);
    return normalizeUpdateSettings(parsed);
  } catch (error) {
    if (error.code !== 'ENOENT') console.warn('Could not read Brightdesk update settings.', error);
    return normalizeUpdateSettings();
  }
}

async function writeUpdateSettings(settings = {}) {
  const next = normalizeUpdateSettings(settings);
  await fs.mkdir(app.getPath('userData'), { recursive: true });
  await fs.writeFile(updateSettingsPath, `${JSON.stringify(next, null, 2)}\n`, { mode: 0o600 });
  return next;
}

function sendUpdateState(state) {
  BrowserWindow.getAllWindows().forEach(window => { if (!window.isDestroyed()) window.webContents.send('updates:state', state); });
  if (!['available', 'downloaded'].includes(state?.status) || (mainWindow && !mainWindow.isDestroyed() && mainWindow.isFocused()) || !Notification.isSupported()) return;
  const title = state.status === 'available' ? 'Brightdesk update available' : 'Brightdesk update ready';
  const notification = new Notification({ title, body: state.message || 'A Brightdesk Office Suite update is ready.', silent: false });
  notification.on('click', () => {
    const target = mainWindow && !mainWindow.isDestroyed() ? mainWindow : BrowserWindow.getAllWindows()[0];
    if (!target || target.isDestroyed()) return;
    if (target.isMinimized()) target.restore();
    target.show();
    target.focus();
  });
  notification.show();
}
function getProductIdForWebContents(webContents) {
  const registered = webContents && productIdByWebContents.get(webContents);
  if (registered) return registered;
  return webContents && mainWindow && webContents === mainWindow.webContents ? applicationId : null;
}

function ensurePagesFeatures() {
  if (pagesFeatureModules) return pagesFeatureModules;
  const { DocxPackageStore } = requireProductModule('pages', 'docx-package-store.js');
  const { RecoveryService } = requireProductModule('pages', 'recovery-service.js');
  pagesFeatureModules = {
    docxEditMap: requireProductModule('pages', 'docx-edit-map.js'),
    speechPermissions: requireProductModule('pages', 'speech-permissions.js')
  };
  docxPackageStore = new DocxPackageStore(app.getPath('userData'));
  recoveryService = new RecoveryService(app.getPath('userData'));
  return pagesFeatureModules;
}

function ensureDecksFeatures() {
  if (!deckFeatureModules) {
    const session = requireProductModule('slides', 'presentation-session.js');
    const manager = createPresentationManager({
      BrowserWindow,
      screen,
      sourceRoot: getProductSourceRoot('slides'),
      session
    });
    deckFeatureModules = { session, manager };
  }
  return deckFeatureModules;
}

function getProductFileServiceForEvent(event) {
  return getProductFileService(getProductIdForWebContents(event?.sender), rootFileService);
}

function getProductFileOpenOptions(event) {
  if (getProductIdForWebContents(event?.sender) !== 'pages') return {};
  ensurePagesFeatures();
  return {
    retainDocxPackage: bytes => docxPackageStore.store(bytes),
    retainDocxModel: (sourceId, model) => docxPackageStore.storeModel(sourceId, model)
  };
}

function installSpeechPermissionHandlers(webContents) {
  if (!webContents?.session || speechPermissionSessions.has(webContents.session)) return;
  const { speechPermissions } = ensurePagesFeatures();
  const mediaSession = webContents.session;
  mediaSession.setPermissionCheckHandler((requestingContents, permission, _origin, details = {}) => {
    const isPagesWindow = getProductIdForWebContents(requestingContents) === 'pages';
    return speechPermissions.canCheckSpeechMediaPermission({
      webContentsIsMain: isPagesWindow,
      permission,
      armed: Date.now() < (speechArmedUntil.get(requestingContents) || 0),
      isMainFrame: details?.isMainFrame === true,
      requestingUrl: details?.requestingUrl,
      expectedUrl: requestingContents && !requestingContents.isDestroyed() ? requestingContents.getURL() : '',
      mediaType: details?.mediaType
    });
  });
  mediaSession.setPermissionRequestHandler((requestingContents, permission, callback, details = {}) => {
    const isPagesWindow = getProductIdForWebContents(requestingContents) === 'pages';
    callback(speechPermissions.canGrantSpeechMediaPermission({
      webContentsIsMain: isPagesWindow,
      permission,
      armed: Date.now() < (speechArmedUntil.get(requestingContents) || 0),
      isMainFrame: details?.isMainFrame === true,
      requestingUrl: details?.requestingUrl,
      expectedUrl: requestingContents && !requestingContents.isDestroyed() ? requestingContents.getURL() : '',
      mediaTypes: details?.mediaTypes
    }));
  });
  speechPermissionSessions.add(mediaSession);
}

function registerApplicationWindow(window, productId = applicationId) {
  const contents = window.webContents;
  authorizedApplicationWindows.add(contents);
  if (productId && supportedApplications.has(productId)) productIdByWebContents.set(contents, productId);
  window.once('closed', () => authorizedApplicationWindows.delete(contents));
  contents.setWindowOpenHandler(() => ({ action: 'deny' }));
  contents.on('will-navigate', event => event.preventDefault());
  window.on('focus', () => { if (autoUpdater && automaticUpdateChecksEnabled) checkForUpdates({ quiet: true }); });
  return window;
}

const windowStatePath = path.join(app.getPath('userData'), 'window-state.json');

function usableScreenAreas() {
  const main = screen.getPrimaryDisplay();
  return [main, ...screen.getAllDisplays().filter(display => display.id !== main.id)].map(display => display.workArea);
}

function rememberWindow(window) {
  window.on('close', () => {
    try { writeWindowState(windowStatePath, { bounds: window.getNormalBounds(), maximized: window.isMaximized() }); }
    catch (error) { console.warn('The window size could not be saved.', error); }
  });
}

// The window appears when its first picture is ready, so there is no white flash.
function showWhenReady(window, maximized) {
  const reveal = () => {
    if (window.isDestroyed() || window.isVisible()) return;
    if (maximized) window.maximize();
    window.show();
  };
  window.once('ready-to-show', reveal);
  window.webContents.once('did-fail-load', reveal);
}

function createWindow({ show = true } = {}) {
  const saved = readWindowState(windowStatePath);
  mainWindow = registerApplicationWindow(new BrowserWindow({
    ...chooseBounds(saved, usableScreenAreas()), minWidth: MIN_SIZE.width, minHeight: MIN_SIZE.height, show: false,
    title: applicationId ? `Brightdesk ${PRODUCT_MANIFEST[applicationId].name}` : 'Brightdesk Office Suite',
    icon: applicationId ? path.join(__dirname, 'assets', 'icons', PRODUCT_MANIFEST[applicationId].iconAsset) : undefined,
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#1b1b1e' : '#f5f6fa',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), partition: getProductSessionPartition(applicationId), contextIsolation: true, nodeIntegration: false, sandbox: true, additionalArguments: applicationId ? [`--brightdesk-app=${applicationId}`] : [] }
  }), applicationId);
  if (show) { rememberWindow(mainWindow); showWhenReady(mainWindow, saved.maximized === true); }
  const rendererPath = resolveProductRendererPath(applicationId, { srcDirectory: __dirname });
  const hasProductRenderer = rendererPath !== path.join(__dirname, 'index.html');
  if (hasProductRenderer && applicationId === 'pages') {
    ensurePagesFeatures();
    installSpeechPermissionHandlers(mainWindow.webContents);
  }
  if (hasProductRenderer && applicationId === 'slides') ensureDecksFeatures();
  return mainWindow.loadFile(rendererPath);
}

function senderIsMain(event) {
  return Boolean(
    event?.sender
      && authorizedApplicationWindows.has(event.sender)
      && !event.sender.isDestroyed()
  );
}
function senderIsProduct(event, productId) {
  return senderIsMain(event) && getProductIdForWebContents(event.sender) === productId;
}
function senderIsMainFrame(event) {
  return senderIsMain(event) && event.senderFrame === event.sender.mainFrame;
}
ipcMain.handle('apps:open', async (event, requestedApplicationId) => {
  if (!senderIsMain(event)) throw new Error('Invalid sender.');
  if (!supportedApplications.has(requestedApplicationId)) throw new Error('Unsupported Brightdesk application.');

  // Every product is a separate program. The Suite only starts the installed one; when it is not
  // installed, the launcher's message says so and nothing else opens.
  return launchProduct(requestedApplicationId, {
    platform: process.platform,
    env: process.env,
    homeDir: app.getPath('home')
  });
});

function requireSuiteProduct(event, productId) {
  if (applicationId || !senderIsMain(event)) throw new Error('Invalid sender.');
  if (!supportedApplications.has(productId)) throw new Error('Unsupported Brightdesk application.');
  return `Brightdesk ${PRODUCT_MANIFEST[productId].name}`;
}

ipcMain.handle('products:list', async event => {
  if (applicationId || !senderIsMain(event)) throw new Error('Invalid sender.');
  const [products, running] = await Promise.all([findInstalledProducts(), findRunningProducts()]);
  return Object.fromEntries(Object.entries(products).map(([id, { installed, version = null }]) => [id, { installed, version, running: installed && running.includes(id) }]));
});
ipcMain.handle('recent-work:list', async event => {
  if (applicationId || !senderIsMain(event)) throw new Error('Invalid sender.');
  return readRecentWork(app.getPath('appData'), Object.keys(PRODUCT_MANIFEST));
});
ipcMain.on('appearance:current', event => { event.returnValue = normalizeAppearance(readWindowState(windowStatePath).appearance); });
ipcMain.handle('appearance:set', (event, value) => {
  if (applicationId || !senderIsMain(event)) throw new Error('Invalid sender.');
  const appearance = normalizeAppearance(value);
  writeWindowState(windowStatePath, { appearance });
  nativeTheme.themeSource = appearance;
  return appearance;
});
ipcMain.handle('updates:find', async (event, reason) => {
  if (applicationId || !senderIsMain(event)) throw new Error('Invalid sender.');
  if (!['opened', 'timer', 'requested'].includes(reason)) throw new Error('Unknown reason for an update check.');
  // Both modes look when the Suite opens. Only Automatic keeps looking while it stays open.
  if (reason === 'timer' && (await readUpdateSettings()).mode !== 'automatic') return null;
  const found = await findUpdates(app.getVersion(), productDelivery.isOn ? { findProductVersions: productDelivery.findVersions } : {});
  // While the Suite fetches its own update there is nothing to ask. It speaks up when the update is ready.
  const fetching = Boolean(autoUpdater && found.suite) && downloadedSuiteVersion !== found.suite
    && mayUpdateByItself(await readUpdateSettings(), found.suite);
  return { ...found, suite: fetching ? null : found.suite };
});
ipcMain.handle('updates:decline-suite', async (event, version) => {
  if (applicationId || !senderIsMain(event)) throw new Error('Invalid sender.');
  await writeUpdateSettings({ ...await readUpdateSettings(), declinedSuiteVersion: version });
  await announceDownloadedSuite();
});
ipcMain.handle('updates:get-suite', async event => {
  if (applicationId || !senderIsMain(event)) throw new Error('Invalid sender.');
  // Choosing Update replaces an earlier "Not now".
  await writeUpdateSettings({ ...await readUpdateSettings(), declinedSuiteVersion: null });
  if (autoUpdater) {
    const check = await autoUpdater.checkForUpdates();
    if (!check?.isUpdateAvailable) return { message: 'The Suite is up to date.' };
    await autoUpdater.downloadUpdate();
    return { message: 'The update is ready. Choose Restart and update.' };
  }
  const release = await findSuiteRelease();
  if (!release.available) return { message: release.message };
  await shell.openExternal(release.url);
  return { message: `Version ${release.version} is open in your browser. Download it and run the installer.` };
});
ipcMain.handle('products:get', async (event, productId) => {
  requireSuiteProduct(event, productId);
  if (productDelivery.isOn) {
    let shown = -1;
    return productDelivery.install(productId, {
      onWaiting: () => { if (!event.sender.isDestroyed()) event.sender.send('products:progress', { id: productId, waiting: true }); },
      installedVersion: (await findInstalledProducts())[productId].version,
      onProgress: ({ received, total }) => {
        const percent = Math.floor(received / total * 100);
        if (percent === shown || event.sender.isDestroyed()) return;
        shown = percent;
        event.sender.send('products:progress', { id: productId, percent, received, total });
      }
    });
  }
  const release = await findProductRelease(productId);
  if (!release.available) return { opened: false, reason: release.reason, message: release.message };
  const { installed, version } = (await findInstalledProducts())[productId];
  if (installed && version === release.version) return { opened: false, reason: 'latest', version, message: `Version ${version} is the latest.` };
  await shell.openExternal(release.url);
  return { opened: true, reason: 'opened', version: release.version, message: `Version ${release.version} is open in your browser. Download it and run the installer.` };
});
ipcMain.handle('products:cancel', (event, productId) => {
  requireSuiteProduct(event, productId);
  productDelivery.cancel(productId);
});
ipcMain.handle('products:open-installer', (event, productId) => {
  requireSuiteProduct(event, productId);
  return productDelivery.openInstaller(productId, file => shell.openPath(file));
});
ipcMain.handle('products:uninstall', async (event, productId, language) => {
  const name = requireSuiteProduct(event, productId);
  const words = getBuiltinLanguage(language) ? (await readBundledLanguagePack(language)).pack.translations : {};
  const { response } = await dialog.showMessageBox(mainWindow, {
    type: 'warning', buttons: [words['uninstall.cancel'] || 'Cancel', words['action.uninstall'] || 'Uninstall'], defaultId: 0, cancelId: 0, noLink: true,
    message: (words['uninstall.question'] || 'Uninstall {name} from this computer?').replace('{name}', name),
    detail: words['uninstall.detail'] || 'The program is removed. Your files and documents stay on this computer.'
  });
  if (response !== 1) return { removed: false, message: '' };
  await uninstallProduct(productId, { trashItem: file => shell.trashItem(file) });
  return { removed: true, message: '' };
});

ipcMain.handle('native:engine-info', event => {
  if (!senderIsMain(event)) throw new Error('Unauthorized native engine request.');
  return nativeEngine.engineInfo();
});

ipcMain.handle('native:chunk-source', (event, source, maxBytes) => {
  if (!senderIsMain(event)) throw new Error('Unauthorized native engine request.');
  if (typeof source !== 'string') throw new TypeError('Source text must be a string.');
  return nativeEngine.chunkSource(source, maxBytes);
});
ipcMain.handle('native:analyze-source', (event, source) => {
  if (!senderIsMain(event)) throw new Error('Unauthorized native engine request.');
  if (typeof source !== 'string') throw new TypeError('Source text must be a string.');
  return nativeEngine.analyzeSource(source);
});
ipcMain.handle('native:normalize-embedding', (event, values) => {
  if (!senderIsMain(event)) throw new Error('Unauthorized native engine request.');
  return nativeEngine.normalizeEmbedding(values);
});
ipcMain.handle('native:cosine-similarity', (event, left, right) => {
  if (!senderIsMain(event)) throw new Error('Unauthorized native engine request.');
  return nativeEngine.cosineSimilarity(left, right);
});
ipcMain.handle('native:rank-embeddings', (event, query, candidates, limit) => {
  if (!senderIsMain(event)) throw new Error('Unauthorized native engine request.');
  return nativeEngine.rankEmbeddings(query, candidates, limit);
});

function termsFilePath() { return path.join(app.getAppPath(), 'TERMS_AND_CONDITIONS.txt'); }
async function readTerms() { return fs.readFile(termsFilePath(), 'utf8'); }
async function hasCurrentTermsAcceptance() {
  try {
    const [terms, record] = await Promise.all([
      readTerms(),
      fs.readFile(path.join(app.getPath('userData'), 'terms-acceptance.json'), 'utf8').then(JSON.parse)
    ]);
    const digest = crypto.createHash('sha256').update(terms).digest('hex');
    return record?.termsSha256 === digest && record?.accepted === true;
  } catch { return false; }
}
function createAgreementWindow() {
  agreementWindow = new BrowserWindow({
    width: 780, height: 820, minWidth: 620, minHeight: 620,
    title: 'Brightdesk Terms and Conditions',
    resizable: true, minimizable: false, maximizable: false,
    webPreferences: {
      preload: path.join(__dirname, 'terms-preload.js'),
      contextIsolation: true, nodeIntegration: false, sandbox: true
    }
  });
  agreementWindow.loadFile(path.join(__dirname, 'terms.html'));
  agreementWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  agreementWindow.webContents.on('will-navigate', event => event.preventDefault());
  agreementWindow.on('closed', () => {
    agreementWindow = null;
    if (!termsAccepted) app.quit();
  });
}
function acceptTermsAndContinue() {
  if (!agreementWindow) return;
  termsAccepted = true;
  agreementWindow.close();
  createWindow();
  initUpdater();
}
ipcMain.handle('terms:get-text', async event => {
  if (!agreementWindow || event.sender !== agreementWindow.webContents) throw new Error('Invalid terms window.');
  return readTerms();
});
ipcMain.handle('terms:accept', async event => {
  if (!agreementWindow || event.sender !== agreementWindow.webContents) throw new Error('Invalid terms window.');
  const terms = await readTerms();
  const termsSha256 = crypto.createHash('sha256').update(terms).digest('hex');
  const record = { accepted: true, termsVersion: '1.0', termsSha256, acceptedAt: new Date().toISOString(), appVersion: app.getVersion() };
  await fs.mkdir(app.getPath('userData'), { recursive: true });
  await fs.writeFile(path.join(app.getPath('userData'), 'terms-acceptance.json'), `${JSON.stringify(record, null, 2)}\n`, { mode: 0o600 });
  acceptTermsAndContinue();
  return { ok: true };
});
ipcMain.handle('terms:decline', event => {
  if (!agreementWindow || event.sender !== agreementWindow.webContents) throw new Error('Invalid terms window.');
  termsAccepted = false;
  app.quit();
  return { ok: true };
});
ipcMain.on('app:version-sync', event => { event.returnValue = app.getVersion(); });
ipcMain.handle('app:version', event => { if (!senderIsMain(event)) throw new Error('Invalid sender.'); return app.getVersion(); });

function sharedResourcesDirectory() {
  return path.join(app.getPath('appData'), 'Brightdesk');
}

async function copyMissingResourceTree(source, destination) {
  let entries;
  try {
    entries = await fs.readdir(source, { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') return;
    throw error;
  }
  await fs.mkdir(destination, { recursive: true });
  for (const entry of entries) {
    const from = path.join(source, entry.name);
    const to = path.join(destination, entry.name);
    if (entry.isDirectory()) {
      await copyMissingResourceTree(from, to);
      continue;
    }
    try {
      await fs.copyFile(from, to, fsNative.constants.COPYFILE_EXCL);
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
    }
  }
}

async function ensureSharedResourcesDirectory() {
  const shared = sharedResourcesDirectory();
  await fs.mkdir(shared, { recursive: true });
  const legacyRoots = new Set([
    app.getPath('userData'),
    path.join(app.getPath('appData'), 'brightdesk-suite'),
    path.join(app.getPath('appData'), 'Brightdesk Office Suite')
  ]);
  for (const legacyRoot of legacyRoots) {
    for (const folder of ['dictionaries', 'language-packs']) {
      await copyMissingResourceTree(path.join(legacyRoot, folder), path.join(shared, folder));
    }
  }
  return shared;
}

function languagePackDirectory() {
  return path.join(sharedResourcesDirectory(), 'language-packs');
}

async function readBundledLanguagePack(code) {
  const metadata = getBuiltinLanguage(code);
  if (!metadata) throw new Error('That language is not in the protected Brightdesk language catalogue.');
  const source = path.join(__dirname, 'languages', metadata.file);
  const pack = validateLanguagePack(JSON.parse(await fs.readFile(source, 'utf8')));
  if (pack.code !== metadata.code) throw new Error('The bundled language pack does not match its protected catalogue entry.');
  return { pack, bytes: await fs.readFile(source) };
}

async function ensureLanguagePackDirectory() {
  const directory = languagePackDirectory();
  await fs.mkdir(directory, { recursive: true });
  const defaultPath = path.join(directory, 'en-AU.json');
  const { pack, bytes } = await readBundledLanguagePack('en-AU');
  await keepOfficialLanguageCopy(defaultPath, bytes);
  await fs.chmod(defaultPath, 0o444).catch(() => {});
  return directory;
}

async function readInstalledLanguagePacks() {
  const directory = await ensureLanguagePackDirectory();
  const packs = [];
  for (const metadata of BUILTIN_LANGUAGES) {
    const filename = `${metadata.code}.json`;
    const target = path.join(directory, filename);
    try {
      await fs.access(target);
      const bundled = await readBundledLanguagePack(metadata.code);
      await keepOfficialLanguageCopy(target, bundled.bytes);
      packs.push(bundled.pack);
      await fs.chmod(target, 0o444).catch(() => {});
    } catch (error) {
      if (error.code !== 'ENOENT') console.warn(`Skipping language pack ${metadata.code}: ${error.message}`);
    }
  }
  if (!packs.some(pack => pack.code === 'en-AU')) throw new Error('The protected default English language pack is missing or has been modified.');
  return packs;
}

ipcMain.handle('languages:list', async event => {
  if (!senderIsMain(event)) throw new Error('Invalid sender.');
  const installed = await readInstalledLanguagePacks();
  const builtIn = BUILTIN_LANGUAGES.map(({ code, name, nativeName, proofingCode, isDefault }) => ({ code, name, nativeName, proofingCode, isDefault }));
  const session = event.sender.session;
  return {
    available: builtIn,
    installed,
    spellCheckerLanguages: process.platform === 'darwin' ? [] : (session.availableSpellCheckerLanguages || []),
    usesNativeMacSpellChecker: process.platform === 'darwin'
  };
});

ipcMain.handle('languages:install', async (event, code) => {
  if (!senderIsMain(event)) throw new Error('Invalid sender.');
  const metadata = getBuiltinLanguage(code);
  if (!metadata) throw new Error('That language is not in the protected Brightdesk language catalogue.');
  const { pack, bytes } = await readBundledLanguagePack(code);
  const directory = await ensureLanguagePackDirectory();
  const destination = path.join(directory, `${pack.code}.json`);
  try {
    const existing = await fs.readFile(destination);
    const existingHash = crypto.createHash('sha256').update(existing).digest();
    const bundledHash = crypto.createHash('sha256').update(bytes).digest();
    if (!crypto.timingSafeEqual(existingHash, bundledHash)) throw new Error('An installed language pack has been modified. Brightdesk will not overwrite it. Reinstall the official application package to restore the protected resource.');
    return { ok: true, code: pack.code, alreadyInstalled: true };
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  await fs.writeFile(destination, bytes, { flag: 'wx', mode: 0o444 });
  await fs.chmod(destination, 0o444).catch(() => {});
  return { ok: true, code: pack.code };
});

connectOwnSpelling({ ipcMain, senderIsMain });
ipcMain.handle('languages:set-proofing', async (event, code) => {
  if (!senderIsMain(event)) throw new Error('Invalid sender.');
  const packs = await readInstalledLanguagePacks();
  const pack = packs.find(item => item.code === code || (item.proofingCode && item.proofingCode === code));
  if (!pack) throw new Error('Install this language pack before selecting it for proofing.');
  if (process.platform === 'darwin') return { ok: true, usesNativeMacSpellChecker: true, supported: true };
  const session = event.sender.session;
  const proofingCode = pack.proofingCode || pack.code;
  // Some languages are checked by src/own-spelling.js.
  const chosen = (await useOwnSpelling(event.sender, proofingCode)) || setSpellingLanguage({ session, proofingCode, userData: app.getPath('userData') });
  if (!chosen) return { ok: false, supported: false, available: session.availableSpellCheckerLanguages || [] };
  return { ok: true, supported: true, code: chosen };
});

ipcMain.handle('dictionaries:list', async event => {
  if (!senderIsMain(event)) throw new Error('Invalid sender.');
  return dictionaryService.installed();
});

ipcMain.handle('dictionaries:catalog', async event => {
  if (!senderIsMain(event)) throw new Error('Invalid sender.');
  const [installed, catalogue] = await Promise.all([dictionaryService.installed(), Promise.resolve(dictionaryService.catalogue())]);
  const installedCodes = new Set(installed.map(item => item.locale.toLowerCase()));
  return catalogue.map(item => ({ ...item, installed: installedCodes.has(item.locale.toLowerCase()) }));
});

ipcMain.handle('dictionaries:install-catalog', async (event, id) => {
  if (!senderIsMain(event)) throw new Error('Invalid sender.');
  return dictionaryService.installCatalogueEntry(id);
});

ipcMain.handle('dictionaries:check', async (event, payload) => {
  if (!senderIsMain(event)) throw new Error('Invalid sender.');
  if (!payload || typeof payload.locale !== 'string' || typeof payload.text !== 'string') throw new Error('A dictionary language and document text are required.');
  return dictionaryService.checkText(payload.locale, payload.text);
});

async function checkForUpdates({ quiet = false, force = false } = {}) {
  if (!updatePublishingConfigured) return { ok: false, message: 'Automatic updates will be available after the Brightdesk GitHub release repository is configured.' };
  if (!autoUpdater) return { ok: false, message: 'The update service is not configured for this build yet.' };
  const now = Date.now();
  if (updateCheckInProgress) return { ok: true, message: 'An update check is already running.' };
  if (!force && now - lastUpdateCheckAt < 5 * 60 * 1000) return { ok: true, message: 'The update service checked recently.' };
  updateCheckInProgress = true; lastUpdateCheckAt = now;
  try { await autoUpdater.checkForUpdates(); return { ok: true }; }
  catch (error) {
    if (!quiet) sendUpdateState({ status: 'error', message: error.message || 'Could not check for updates.' });
    return { ok: false, message: error.message || 'Could not check for updates.' };
  } finally { updateCheckInProgress = false; }
}

function configureAutomaticUpdateChecks(enabled) {
  automaticUpdateChecksEnabled = enabled === true;
  if (updateCheckTimeout) clearTimeout(updateCheckTimeout);
  if (updateCheckInterval) clearInterval(updateCheckInterval);
  updateCheckTimeout = null;
  updateCheckInterval = null;
  if (!autoUpdater) return;
  if (!automaticUpdateChecksEnabled) {
    sendUpdateState({ status: 'manual', message: 'Manual updates are on. Brightdesk checks only when you ask.' });
    return;
  }
  updateCheckTimeout = setTimeout(() => checkForUpdates({ quiet: true, force: true }), 12000);
  updateCheckInterval = setInterval(() => checkForUpdates({ quiet: true, force: true }), 6 * 60 * 60 * 1000);
}

async function announceDownloadedSuite() {
  if (!autoUpdater || !downloadedSuiteVersion) return;
  const installsOnClose = mayUpdateByItself(await readUpdateSettings(), downloadedSuiteVersion);
  autoUpdater.autoInstallOnAppQuit = installsOnClose;
  sendUpdateState({ status: 'downloaded', version: downloadedSuiteVersion, installsOnClose, message: `Brightdesk Office Suite ${downloadedSuiteVersion} is ready to install.` });
}

async function initUpdater() {
  if (!app.isPackaged) return;
  const settings = await readUpdateSettings();
  if (!updatePublishingConfigured) {
    sendUpdateState({ status: 'unavailable', message: 'Automatic updates are not configured for this build yet.' });
    return;
  }
  if (process.platform === 'linux' && !process.env.APPIMAGE) {
    sendUpdateState({ status: 'external', message: 'For .deb installs, update Brightdesk with your Linux package manager or install the latest .deb.' });
    return;
  }
  try {
    ({ autoUpdater } = require('electron-updater'));
    // Nothing is downloaded or installed until the version has been compared with the saved choice.
    Object.assign(autoUpdater, { autoDownload: false, autoInstallOnAppQuit: false, requestHeaders: UPDATE_REQUEST_HEADERS });
    autoUpdater.allowUnverifiedLinuxPackages = false;
    autoUpdater.on('checking-for-update', () => sendUpdateState({ status: 'checking', message: 'Checking for updates…' }));
    autoUpdater.on('update-available', async info => {
      if (!mayUpdateByItself(await readUpdateSettings(), info.version)) return;
      // A failed download is reported by the updater's own error event.
      autoUpdater.downloadUpdate().catch(() => {});
    });
    autoUpdater.on('update-not-available', () => sendUpdateState({ status: 'current', message: 'Brightdesk is up to date.' }));
    autoUpdater.on('download-progress', p => sendUpdateState({ status: 'downloading', message: `Downloading update: ${Math.round(p.percent)}%` }));
    autoUpdater.on('update-downloaded', async info => {
      downloadedSuiteVersion = info.version;
      await announceDownloadedSuite();
    });
    autoUpdater.on('error', err => sendUpdateState({ status: 'error', message: err.message || 'Update check failed.' }));
    configureAutomaticUpdateChecks(settings.mode === 'automatic');
  } catch (error) { sendUpdateState({ status: 'unavailable', message: 'Update service is not configured in this build.' }); }
}

ipcMain.handle('file:open', async event => {
  if (!senderIsMain(event)) throw new Error('Invalid sender.');
  const result = await dialog.showOpenDialog(BrowserWindow.fromWebContents(event.sender), {
    properties: ['openFile'],
    filters: [{ name: 'Office files', extensions: ['docx','xlsx','xlsm','csv','tsv','pptx','txt','md','html','bdesk'] }, { name: 'All files', extensions: ['*'] }]
  });
  if (result.canceled || !result.filePaths[0]) return null;
  return getProductFileServiceForEvent(event).openOfficeFile(result.filePaths[0], getProductFileOpenOptions(event));
});
ipcMain.handle('file:export', async (event, payload) => {
  if (!senderIsMain(event)) throw new Error('Invalid sender.');
  if (!payload || !['pages','sheets','slides','notes'].includes(payload.kind)) throw new Error('Unsupported export request.');
  const filters = {
    pages: [{ name: 'DOCX document', extensions: ['docx'] }, { name: 'HTML', extensions: ['html'] }],
    sheets: [{ name: 'XLSX workbook', extensions: ['xlsx'] }, { name: 'CSV', extensions: ['csv'] }],
    slides: [{ name: 'PPTX presentation', extensions: ['pptx'] }],
    notes: [{ name: 'Markdown', extensions: ['md'] }, { name: 'Text', extensions: ['txt'] }]
  }[payload.kind];
  const result = await dialog.showSaveDialog(BrowserWindow.fromWebContents(event.sender), { defaultPath: cleanFileName(payload.title), filters });
  if (result.canceled || !result.filePath) return { canceled: true };
  const filePath = ensureExtension(result.filePath, filters[0]?.extensions?.[0]);
  await getProductFileServiceForEvent(event).exportOfficeFile(payload, filePath);
  return { canceled: false, filePath };
});
ipcMain.handle('project:save', async (event, project) => {
  if (!senderIsMain(event)) throw new Error('Invalid sender.');
  const result = await dialog.showSaveDialog(BrowserWindow.fromWebContents(event.sender), { defaultPath: cleanFileName(project?.title || 'Brightdesk project') + '.bdesk', filters: [{ name: 'Brightdesk project', extensions: ['bdesk'] }] });
  if (result.canceled || !result.filePath) return { canceled: true };
  const filePath = ensureExtension(result.filePath, 'bdesk');
  await getProductFileServiceForEvent(event).exportOfficeFile({ project }, filePath); return { canceled: false, filePath };
});
ipcMain.handle('project:open', async event => {
  if (!senderIsMain(event)) throw new Error('Invalid sender.');
  const result = await dialog.showOpenDialog(BrowserWindow.fromWebContents(event.sender), { properties: ['openFile'], filters: [{ name: 'Brightdesk project', extensions: ['bdesk'] }] });
  if (result.canceled || !result.filePaths[0]) return null;
  return getProductFileServiceForEvent(event).openOfficeFile(result.filePaths[0], getProductFileOpenOptions(event));
});
ipcMain.handle('file:pdf', async (event, payload) => {
  if (!senderIsMain(event)) throw new Error('Invalid sender.');
  const result = await dialog.showSaveDialog(BrowserWindow.fromWebContents(event.sender), { defaultPath: cleanFileName(payload?.title || 'Brightdesk document') + '.pdf', filters: [{ name: 'PDF document', extensions: ['pdf'] }] });
  if (result.canceled || !result.filePath) return { canceled: true };
  const filePath = ensureExtension(result.filePath, 'pdf');
  const pdf = await event.sender.printToPDF({ printBackground: true, pageSize: 'A4', margins: { top: 0.55, bottom: 0.55, left: 0.6, right: 0.6 } });
  await fs.writeFile(filePath, pdf); return { canceled: false, filePath };
});
ipcMain.handle('speech:arm-microphone', event => {
  if (!senderIsProduct(event, 'pages') || !senderIsMainFrame(event)) throw new Error('Invalid speech permission request.');
  const expiresAt = Date.now() + 10_000;
  speechArmedUntil.set(event.sender, expiresAt);
  return { armed: true, expiresAt };
});
ipcMain.handle('speech:disarm-microphone', event => {
  if (!senderIsProduct(event, 'pages') || !senderIsMainFrame(event)) throw new Error('Invalid speech permission request.');
  speechArmedUntil.delete(event.sender);
  return { armed: false };
});
ipcMain.handle('docx:read-source-model', async (event, sourceId) => {
  if (!senderIsProduct(event, 'pages')) throw new Error('Structured Word source models are available only in Brightdesk Pages.');
  ensurePagesFeatures();
  return docxPackageStore.readModel(sourceId);
});
ipcMain.handle('docx:bind-source-paragraphs', async (event, payload) => {
  if (!senderIsProduct(event, 'pages')) throw new Error('DOCX source mapping is available only in Brightdesk Pages.');
  if (!payload || typeof payload.sourceId !== 'string' || !Array.isArray(payload.projection)) {
    throw new Error('The DOCX source mapping request is invalid.');
  }
  ensurePagesFeatures();
  const model = await docxPackageStore.readModel(payload.sourceId);
  return pagesFeatureModules.docxEditMap.createDocxSourceParagraphBindings(model, payload.projection);
});
ipcMain.handle('recovery:list', async event => {
  if (!senderIsProduct(event, 'pages')) throw new Error('Document recovery is available only in Brightdesk Pages.');
  ensurePagesFeatures();
  return recoveryService.listSnapshots();
});
ipcMain.handle('recovery:save', async (event, snapshot) => {
  if (!senderIsProduct(event, 'pages')) throw new Error('Document recovery is available only in Brightdesk Pages.');
  ensurePagesFeatures();
  return recoveryService.saveSnapshot(snapshot);
});
ipcMain.handle('recovery:read', async (event, id) => {
  if (!senderIsProduct(event, 'pages')) throw new Error('Document recovery is available only in Brightdesk Pages.');
  ensurePagesFeatures();
  return recoveryService.readSnapshot(id);
});
ipcMain.handle('recovery:delete', async (event, id) => {
  if (!senderIsProduct(event, 'pages')) throw new Error('Document recovery is available only in Brightdesk Pages.');
  ensurePagesFeatures();
  return recoveryService.deleteSnapshot(id);
});
ipcMain.handle('presentation:start', async (event, payload) => {
  if (!senderIsProduct(event, 'slides') || event.senderFrame !== event.sender.mainFrame) {
    throw new Error('Presentation controls are available only in the main Brightdesk Decks window.');
  }
  const features = ensureDecksFeatures();
  return features.manager.start(BrowserWindow.fromWebContents(event.sender), payload);
});
ipcMain.on('presentation:control', (event, control) => {
  if (deckFeatureModules?.manager) deckFeatureModules.manager.control(event.sender, control);
});
ipcMain.on('presentation:end', event => {
  if (deckFeatureModules?.manager) deckFeatureModules.manager.end(event.sender);
});
ipcMain.handle('downloads:desktop-installer', async (event, productId) => {
  if (!senderIsProduct(event, 'lists')) throw new Error('Desktop installer links are available only from Brightdesk Lists.');
  const download = createDesktopInstallerDownload({
    productId,
    platform: process.platform,
    version: packageConfig.version
  });
  await shell.openExternal(download.url);
  return { ok: true, filename: download.fileName, url: download.url };
});

ipcMain.handle('updates:check', async event => { if (!senderIsMain(event)) throw new Error('Invalid sender.'); return checkForUpdates({ force: true }); });
ipcMain.handle('updates:download', async event => { if (!senderIsMain(event)) throw new Error('Invalid sender.'); if (!autoUpdater) return { ok: false }; await autoUpdater.downloadUpdate(); return { ok: true }; });
ipcMain.handle('updates:install', async event => { if (!senderIsMain(event)) throw new Error('Invalid sender.'); if (!autoUpdater) return { ok: false }; autoUpdater.quitAndInstall(); return { ok: true }; });
ipcMain.handle('updates:settings', async event => { if (!senderIsMain(event)) throw new Error('Invalid sender.'); return readUpdateSettings(); });
ipcMain.handle('updates:set-settings', async (event, payload) => {
  if (!senderIsMain(event)) throw new Error('Invalid sender.');
  const settings = await writeUpdateSettings({ ...await readUpdateSettings(), mode: payload?.mode });
  await announceDownloadedSuite();
  configureAutomaticUpdateChecks(settings.mode === 'automatic');
  return settings;
});

async function runPackagedStartupSmokeTest() {
  try {
    assertPackagedVersion(app.getVersion(), packageConfig.version);
    await readTerms();
    await readBundledLanguagePack('en-AU');
    await createWindow({ show: false });
    const startupState = await mainWindow.webContents.executeJavaScript(`({
      title: document.title,
      hasSidebar: Boolean(document.querySelector('.sidebar')),
      hasAppManager: Boolean(document.querySelector('#app-manager')),
      hasLanguageManager: Boolean(document.querySelector('#language-manager'))
    })`);
    assertMainWindowReady(startupState);
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.destroy();
    app.exit(0);
  } catch (error) {
    console.error('Brightdesk packaged startup smoke test failed:', error.message);
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.destroy();
    app.exit(1);
  }
}

app.whenReady().then(async () => {
  if (!hasSingleInstanceLock) return;
  app.setName(packageConfig.productName || packageConfig.build?.productName || (applicationId ? `Brightdesk ${PRODUCT_MANIFEST[applicationId].name}` : 'Brightdesk Office Suite'));
  if (process.platform === 'win32') app.setAppUserModelId(applicationId ? `org.brightdesk.${applicationId}` : 'org.brightdesk.suite');
  const sharedResources = await ensureSharedResourcesDirectory();
  dictionaryService = new DictionaryService(sharedResources);
  voiceManagerHost = createVoiceManagerHost({
    electron: require('electron'),
    productName: 'Brightdesk Office Suite',
    getMainWindow: () => mainWindow
  });
  // macOS needs its own menu for Copy, Paste, Hide and Quit to work from the keyboard.
  Menu.setApplicationMenu(process.platform === 'darwin'
    ? Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'windowMenu' }])
    : null);
  // The page follows this setting, and so does the title bar. Light unless the person chose otherwise.
  nativeTheme.themeSource = applicationId ? 'light' : normalizeAppearance(readWindowState(windowStatePath).appearance);
  if (process.env.BRIGHTDESK_SCREENSHOT_CAPTURE_TEST === '1') {
    await runScreenshotCaptureTest({
      app,
      packageVersion: packageConfig.version,
      readTerms,
      readBundledLanguagePack,
      createWindow,
      getMainWindow: () => mainWindow
    });
    return;
  }
  if (process.env.BRIGHTDESK_STARTUP_SMOKE_TEST === '1') {
    await runPackagedStartupSmokeTest();
    return;
  }
  const requireFirstLaunchTerms = shouldRequireFirstLaunchTerms({ platform: process.platform, isPackaged: app.isPackaged });
  termsAccepted = requireFirstLaunchTerms ? await hasCurrentTermsAcceptance() : true;
  if (termsAccepted) { createWindow(); initUpdater(); } else { createAgreementWindow(); }
  app.on('activate', () => {
    if (!mainWindow || mainWindow.isDestroyed()) {
      if (termsAccepted) createWindow(); else createAgreementWindow();
    }
  });
});
app.on('before-quit', () => { void voiceManagerHost?.dispose(); });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });

