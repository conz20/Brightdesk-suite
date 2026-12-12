const { app, BrowserWindow, Menu, ipcMain, dialog, Notification, shell } = require('electron');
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
const { spawn: childSpawn, execFile: childExecFile } = require('node:child_process');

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
const { openOfficeFile, exportOfficeFile, cleanFileName, ensureExtension } = require('./file-service');
const { BUILTIN_LANGUAGES, validateLanguagePack, getBuiltinLanguage } = require('./language-service');
const { DictionaryService } = require('./dictionary-service');
const { DEFAULT_UPDATE_SETTINGS, normalizeUpdateSettings, getUpdaterPreferences } = require('./update-policy');
const { shouldRequireFirstLaunchTerms } = require('./installer-terms-policy');
const { launchProduct, PRODUCT_MANIFEST } = require('./product-launcher');
const { createProductWindowManager } = require('./product-window-manager');
const { createReleaseCatalogueStore } = require('./release-catalogue-store');
const { createReleaseCatalogueClient } = require('./release-catalogue-client');
const { TRUSTED_RELEASE_KEYS } = require('./release-trusted-keys');
const { downloadVerifiedInstaller } = require('./release-installer-download');
const { openVerifiedInstaller } = require('./release-installer-open');
const { detectProductInstallations, parseDpkgPackageStatus } = require('./product-install-state');
const { createProductOperationQueue } = require('./product-operation-queue');
const { readProductOperationHistory, writeProductOperationHistory } = require('./product-operation-history');
const { compareStableReleaseVersions } = require('./release-manifest-trust');
const { assertMinimumOsCompatibility } = require('./minimum-os-compatibility');
const { resolveProductUninstallPlan } = require('./product-uninstaller');
const { executeProductUninstallPlan } = require('./product-uninstall-executor');
let mainWindow;
let agreementWindow;
let termsAccepted = false;
let autoUpdater;
const updatePublishingConfigured = Array.isArray(packageConfig.build?.publish) && packageConfig.build.publish.some(item => item?.provider === 'github' && item?.owner && item.owner !== 'YOUR_GITHUB_ACCOUNT');
let updateCheckInProgress = false;
let lastUpdateCheckAt = 0;
let updateCheckTimeout = null;
let updateCheckInterval = null;
let automaticUpdateChecksEnabled = DEFAULT_UPDATE_SETTINGS.autoCheck;
let dictionaryService;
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
const releaseCatalogueStore = createReleaseCatalogueStore({
  filePath: path.join(app.getPath('userData'), 'release-catalogue-state.json')
});
const releaseCatalogueClient = createReleaseCatalogueClient({
  trustedKeys: TRUSTED_RELEASE_KEYS,
  installedVersion: packageConfig.version,
  store: releaseCatalogueStore
});
const verifiedInstallerDirectory = path.join(app.getPath('downloads'), 'Brightdesk Verified Installers');

function assertInstallerMinimumOs(installer) {
  const currentVersion = typeof process.getSystemVersion === 'function'
    ? process.getSystemVersion()
    : '';
  return assertMinimumOsCompatibility({
    platform: process.platform,
    currentVersion,
    minimumOsVersion: installer?.minimumOsVersion
  });
}

const productOperationHistoryPath = path.join(app.getPath('userData'), 'product-operation-history.json');
const restoredProductOperationHistory = readProductOperationHistory(productOperationHistoryPath);
let lastProductOperationHistoryWrite = 0;

function queryDebPackageRemoval(packageName) {
  return new Promise((resolve, reject) => {
    childExecFile('dpkg-query', ['-W', '-f=${Status}\\t${Version}\\n', packageName], {
      encoding: 'utf8',
      windowsHide: true,
      timeout: 10000,
      maxBuffer: 256 * 1024,
      shell: false
    }, (error, stdout, stderr) => {
      if (error) {
        if (error.code === 1 || /no packages found matching/i.test(stderr || '')) {
          resolve({ installed: false, version: null });
          return;
        }
        reject(new Error('Brightdesk could not verify the removed DEB package: ' + (error.message || 'package query failed')));
        return;
      }
      resolve(parseDpkgPackageStatus(stdout));
    });
  });
}

async function executeNativeProductUninstall(job, reportProgress) {
  const installations = await detectProductInstallations({
    platform: process.platform,
    architecture: process.arch,
    homeDir: app.getPath('home'),
    env: process.env,
    verifyAppImage: verifyRegisteredAppImage
  });
  const installation = installations.find(item => item.applicationId === job.productId);
  const plan = resolveProductUninstallPlan(job.productId, installation, {
    platform: process.platform,
    homeDir: app.getPath('home'),
    env: process.env
  });
  const product = PRODUCT_MANIFEST[job.productId];
  const targetWindow = mainWindow && !mainWindow.isDestroyed()
    ? mainWindow
    : null;
  const confirmationDetails = plan.action === 'run-windows-uninstaller'
    ? 'Brightdesk will run the exact registered NSIS uninstaller inside the product installation folder. Your documents and personal files are not selected for removal. Windows may show its own confirmation or permission prompt.'
    : plan.action === 'move-macos-app-bundle-to-trash'
      ? 'Only the Brightdesk ' + product.name + '.app bundle in Applications will be moved to Trash. Documents, settings and other files are left in place.'
      : plan.action === 'remove-linux-deb-package'
        ? 'Brightdesk will ask the system package manager to remove only ' + plan.packageName + '. It will not purge configuration or remove your documents and personal files. Linux may ask for administrator approval.'
        : 'Only the registered user-owned Brightdesk AppImage and its matching desktop-menu entry will be removed. The AppImage is moved to Trash; documents and settings remain in place.';

  const options = {
    type: 'warning',
    title: 'Uninstall Brightdesk ' + product.name + '?',
    message: 'Remove the standalone Brightdesk ' + product.name + ' application from this device?',
    detail: confirmationDetails,
    buttons: ['Uninstall application', 'Cancel'],
    defaultId: 1,
    cancelId: 1,
    noLink: true
  };
  const answer = targetWindow
    ? await dialog.showMessageBox(targetWindow, options)
    : await dialog.showMessageBox(options);
  if (answer.response !== 0) {
    const cancelled = new Error('You chose not to uninstall Brightdesk ' + product.name + '.');
    cancelled.code = 'BRIGHTDESK_USER_CANCELLED';
    throw cancelled;
  }

  const refreshedInstallations = await detectProductInstallations({
    platform: process.platform,
    architecture: process.arch,
    homeDir: app.getPath('home'),
    env: process.env,
    verifyAppImage: verifyRegisteredAppImage
  });
  const refreshedInstallation = refreshedInstallations.find(item => item.applicationId === job.productId);
  const refreshedPlan = resolveProductUninstallPlan(job.productId, refreshedInstallation, {
    platform: process.platform,
    homeDir: app.getPath('home'),
    env: process.env
  });
  if (JSON.stringify(refreshedPlan) !== JSON.stringify(plan)) {
    throw new Error('The registered Brightdesk installation changed while the confirmation dialog was open. Refresh installation status and try again.');
  }

  reportProgress(10, 'Rechecking the registered Brightdesk installation');
  const result = await executeProductUninstallPlan(plan, {
    spawnProcess: childSpawn,
    execFile: childExecFile,
    fileSystem: fs,
    trashItem: filePath => shell.trashItem(filePath),
    verifyAppImage: verifyRegisteredAppImage
  });

  let packageRemoved = false;
  if (plan.action === 'remove-linux-deb-package') {
    const packageStatus = await queryDebPackageRemoval(plan.packageName);
    if (packageStatus.installed !== false) {
      throw new Error('The Linux package manager has not confirmed removal of ' + plan.packageName + '.');
    }
    packageRemoved = true;
  }

  reportProgress(85, 'Checking the operating-system installation record');
  const after = await detectProductInstallations({
    platform: process.platform,
    architecture: process.arch,
    homeDir: app.getPath('home'),
    env: process.env,
    verifyAppImage: verifyRegisteredAppImage
  });
  const remaining = after.find(item => item.applicationId === job.productId);
  const registeredPathRemoved = result.registeredPathRemoved === true;
  const uninstalled = remaining?.installed === false;
  if (!uninstalled && !packageRemoved && !registeredPathRemoved) {
    throw new Error('The operating system has not confirmed removal of the Brightdesk application. Its files and documents have not been touched by Brightdesk.');
  }

  reportProgress(100, uninstalled
    ? 'Standalone application removed; user data preserved'
    : packageRemoved ? 'DEB package removed; checking for other registered copies' : 'Registered application removed; checking for other installations');
  return {
    applicationId: job.productId,
    uninstalled,
    packageRemoved,
    registeredPathRemoved,
    desktopEntryCleanupPending: result.desktopEntryCleanupPending === true,
    anotherInstallationRemains: remaining?.installed === true,
    installationStatusUnconfirmed: remaining?.installed === null,
    action: result.action,
    userDataPreserved: true,
    installationConfirmed: uninstalled
  };
}

const productOperationQueue = createProductOperationQueue({
  maxConcurrent: 2,
  initialJobs: restoredProductOperationHistory,
  execute: async (job, { signal, reportProgress }) => {
    if (job.operation === 'uninstall') {
      return executeNativeProductUninstall(job, reportProgress);
    }
    if (!['install', 'update'].includes(job.operation)) {
      throw new Error('Repair is not enabled until its data-preserving platform recovery handler is available.');
    }

    reportProgress(5, 'Checking the signed Brightdesk release catalogue');
    const installer = releaseCatalogueClient.getVerifiedInstaller(
      job.productId,
      process.platform,
      process.arch,
      job.format
    );
    assertInstallerMinimumOs(installer);

    const installations = await detectProductInstallations({
      platform: process.platform,
      architecture: process.arch,
      homeDir: app.getPath('home'),
      env: process.env,
      verifyAppImage: verifyRegisteredAppImage
    });
    const installed = installations.find(item => item.applicationId === job.productId);
    if (job.operation === 'install' && installed?.installed === true) {
      throw new Error('This product is already confirmed as installed. Choose a signed update instead.');
    }
    if (job.operation === 'update') {
      if (installed?.installed !== true || !installed.version) {
        throw new Error('Brightdesk cannot confirm the installed version. Refresh installation status before preparing an update.');
      }
      if (compareStableReleaseVersions(installer.version, installed.version) !== 1) {
        throw new Error('No newer signed Brightdesk version is available for this product.');
      }
    }

    reportProgress(10, 'Downloading the signed installer from Brightdesk GitHub releases');
    const downloaded = await downloadVerifiedInstaller({
      installer,
      destinationDirectory: verifiedInstallerDirectory,
      signal,
      onProgress: progress => {
        const percent = 10 + Math.floor(progress.percent * 0.8);
        reportProgress(percent, 'Downloading and verifying · '
          + progress.downloadedBytes.toLocaleString('en') + ' of '
          + progress.totalBytes.toLocaleString('en') + ' bytes');
      }
    });

    reportProgress(95, 'Signed package verified and saved');
    return {
      applicationId: downloaded.applicationId,
      version: downloaded.version,
      filename: downloaded.filename,
      sizeBytes: downloaded.sizeBytes,
      sha256: downloaded.sha256,
      format: downloaded.format,
      minimumOsVersion: downloaded.minimumOsVersion,
      verified: true,
      stage: 'installer-ready',
      installationConfirmed: false
    };
  },
  onChange: (job, jobs) => {
    const now = Date.now();
    const terminal = ['completed', 'failed', 'cancelled'].includes(job.state);
    if (terminal || now - lastProductOperationHistoryWrite >= 1000) {
      lastProductOperationHistoryWrite = now;
      try {
        writeProductOperationHistory(productOperationHistoryPath, jobs);
      } catch (error) {
        console.warn('Brightdesk local operation history could not be saved.', error);
      }
    }
    for (const contents of authorizedApplicationWindows) {
      if (!contents.isDestroyed()) {
        contents.send('apps:operation-state', { jobs });
      }
    }
  }
});
async function verifyRegisteredAppImage({ applicationId, filePath } = {}) {
  let installer;
  try {
    installer = releaseCatalogueClient.getVerifiedInstaller(
      applicationId,
      process.platform,
      process.arch,
      'appimage'
    );
  } catch {
    return false;
  }

  if (typeof filePath !== 'string'
    || path.basename(filePath) !== installer.file
    || !path.isAbsolute(filePath)) {
    return false;
  }

  let handle;
  try {
    const before = await fs.lstat(filePath);
    if (before.isSymbolicLink() || !before.isFile() || before.size !== installer.sizeBytes || (before.mode & 0o111) === 0) {
      return false;
    }

    const flags = fsNative.constants.O_RDONLY | (fsNative.constants.O_NOFOLLOW || 0);
    handle = await fs.open(filePath, flags);
    const opened = await handle.stat();
    if (!opened.isFile()
      || opened.dev !== before.dev
      || opened.ino !== before.ino
      || opened.size !== before.size
      || (opened.mode & 0o111) === 0
      || opened.mtimeMs !== before.mtimeMs
      || opened.ctimeMs !== before.ctimeMs) {
      return false;
    }

    const hash = crypto.createHash('sha256');
    let totalBytes = 0;
    for await (const chunk of handle.createReadStream({ autoClose: false })) {
      totalBytes += chunk.length;
      if (totalBytes > installer.sizeBytes) return false;
      hash.update(chunk);
    }

    const after = await handle.stat();
    if (after.dev !== opened.dev
      || after.ino !== opened.ino
      || after.size !== opened.size
      || after.mtimeMs !== opened.mtimeMs
      || after.ctimeMs !== opened.ctimeMs
      || totalBytes !== installer.sizeBytes) {
      return false;
    }

    return hash.digest('hex') === installer.sha256
      ? Object.freeze({ verified: true, version: installer.version })
      : false;
  } catch {
    return false;
  } finally {
    if (handle) {
      try { await handle.close(); } catch {}
    }
  }
}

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
function registerApplicationWindow(window) {
  const contents = window.webContents;
  authorizedApplicationWindows.add(contents);
  window.once('closed', () => authorizedApplicationWindows.delete(contents));
  contents.setWindowOpenHandler(() => ({ action: 'deny' }));
  contents.on('will-navigate', event => event.preventDefault());
  window.on('focus', () => { if (autoUpdater && automaticUpdateChecksEnabled) checkForUpdates({ quiet: true }); });
  return window;
}

function createWindow({ show = true } = {}) {
  mainWindow = registerApplicationWindow(new BrowserWindow({
    width: 1440, height: 920, minWidth: 980, minHeight: 680, show,
    title: applicationId ? `Brightdesk ${PRODUCT_MANIFEST[applicationId].name}` : 'Brightdesk Office Suite',
    icon: applicationId ? path.join(__dirname, 'assets', 'icons', PRODUCT_MANIFEST[applicationId].iconAsset) : undefined,
    backgroundColor: '#f5f6fa',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, additionalArguments: applicationId ? [`--brightdesk-app=${applicationId}`] : [] }
  }));
  return mainWindow.loadFile(path.join(__dirname, 'index.html'));
}

function createSuiteProductWindow(requestedApplicationId) {
  const entry = PRODUCT_MANIFEST[requestedApplicationId];
  const window = registerApplicationWindow(new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 980,
    minHeight: 680,
    show: true,
    title: `Brightdesk ${entry.name}`,
    icon: path.join(__dirname, 'assets', 'icons', entry.iconAsset),
    backgroundColor: '#f5f6fa',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      additionalArguments: [`--brightdesk-app=${requestedApplicationId}`, '--brightdesk-suite-window=1']
    }
  }));
  return { window, ready: window.loadFile(path.join(__dirname, 'index.html')) };
}

const productWindowManager = createProductWindowManager({
  productIds: [...supportedApplications],
  createWindow: createSuiteProductWindow
});

function senderIsMain(event) {
  return Boolean(
    event?.sender
      && authorizedApplicationWindows.has(event.sender)
      && !event.sender.isDestroyed()
  );
}
ipcMain.handle('apps:installed-state', async event => {
  if (!senderIsMain(event)) throw new Error('Invalid sender.');
  if (applicationId) throw new Error('Open Brightdesk Office Suite to manage product installations.');
  return detectProductInstallations({
    platform: process.platform,
    architecture: process.arch,
    homeDir: app.getPath('home'),
    env: process.env,
    verifyAppImage: verifyRegisteredAppImage
  });
});
ipcMain.handle('apps:open-installed', async (event, requestedApplicationId) => {
  if (!senderIsMain(event)) throw new Error('Invalid sender.');
  if (applicationId) throw new Error('Open Brightdesk Office Suite to launch installed products.');
  if (!supportedApplications.has(requestedApplicationId)) throw new Error('Unsupported Brightdesk application.');

  const installations = await detectProductInstallations({
    platform: process.platform,
    architecture: process.arch,
    homeDir: app.getPath('home'),
    env: process.env,
    verifyAppImage: verifyRegisteredAppImage
  });
  const installation = installations.find(item => item.applicationId === requestedApplicationId);
  if (installation?.installed !== true) {
    throw new Error('Brightdesk ' + PRODUCT_MANIFEST[requestedApplicationId].name
      + ' is not confirmed as installed on this device. Refresh the installation status after completing its installer.');
  }

  const launchOptions = {
    platform: process.platform,
    env: process.env,
    homeDir: app.getPath('home')
  };
  if (installation.source === 'linux-appimage-desktop-entry') {
    launchOptions.appImagePath = installation.installLocation;
  }
  return launchProduct(requestedApplicationId, launchOptions);
});

ipcMain.handle('apps:open', async (event, requestedApplicationId) => {
  if (!senderIsMain(event)) throw new Error('Invalid sender.');
  if (!supportedApplications.has(requestedApplicationId)) throw new Error('Unsupported Brightdesk application.');

  // A separately packaged product keeps its own native OS application identity.
  // The Suite opens its bundled products as independent windows in the Suite process.
  if (applicationId) {
    return launchProduct(requestedApplicationId, {
      platform: process.platform,
      env: process.env,
      homeDir: app.getPath('home')
    });
  }

  const opened = productWindowManager.open(requestedApplicationId);
  await opened.ready;
  return {
    ok: true,
    applicationId: requestedApplicationId,
    kind: 'suite-product-window',
    created: opened.created
  };
});
ipcMain.handle('apps:download-installer', async (event, requestedApplicationId, requestedFormat = null) => {
  if (!senderIsMain(event)) throw new Error('Invalid sender.');
  if (applicationId) {
    throw new Error('Open Brightdesk Office Suite to manage product installers.');
  }
  if (!supportedApplications.has(requestedApplicationId)) {
    throw new Error('Unsupported Brightdesk application.');
  }

  // The renderer supplies only the fixed product ID. The URL, version, filename,
  // expected size and digest all come from the last successfully verified manifest.
  const installer = releaseCatalogueClient.getVerifiedInstaller(
    requestedApplicationId,
    process.platform,
    process.arch,
    requestedFormat
  );
  assertInstallerMinimumOs(installer);
  const result = await downloadVerifiedInstaller({
    installer,
    destinationDirectory: verifiedInstallerDirectory
  });

  return {
    ok: true,
    applicationId: result.applicationId,
    version: result.version,
    filename: result.filename,
    sizeBytes: result.sizeBytes,
    sha256: result.sha256,
    format: result.format,
    minimumOsVersion: result.minimumOsVersion,
    verified: result.verified
  };
});
ipcMain.handle('apps:open-installer', async (event, requestedApplicationId, requestedFormat = null) => {
  if (!senderIsMain(event)) throw new Error('Invalid sender.');
  if (applicationId) throw new Error('Open Brightdesk Office Suite to manage product installers.');
  if (!supportedApplications.has(requestedApplicationId)) throw new Error('Unsupported Brightdesk application.');

  const installer = releaseCatalogueClient.getVerifiedInstaller(
    requestedApplicationId,
    process.platform,
    process.arch,
    requestedFormat
  );
  assertInstallerMinimumOs(installer);
  const isAppImage = installer.format === 'appimage';
  const result = await openVerifiedInstaller({
    installer,
    destinationDirectory: verifiedInstallerDirectory,
    confirmOpen: async details => {
      const target = BrowserWindow.fromWebContents(event.sender);
      const answer = await dialog.showMessageBox(target, {
        type: 'warning',
        title: isAppImage ? 'Run Brightdesk AppImage?' : 'Open Brightdesk installer?',
        message: isAppImage
          ? 'Run the verified portable Brightdesk ' + PRODUCT_MANIFEST[requestedApplicationId].name + ' AppImage?'
          : 'Open the verified Brightdesk ' + PRODUCT_MANIFEST[requestedApplicationId].name + ' installer?',
        detail: isAppImage
          ? details.filename + ' has been checked against the signed Brightdesk release. This is a portable application and does not install a DEB package or create an OS-managed application registration.'
          : details.filename + ' has been checked against the signed Brightdesk release. Your operating system may ask for permission. Opening the installer does not confirm that installation has completed.',
        buttons: isAppImage ? ['Run AppImage', 'Cancel'] : ['Open installer', 'Cancel'],
        defaultId: 1,
        cancelId: 1,
        noLink: true
      });
      return answer.response === 0;
    },
    openPath: async filePath => {
      if (!isAppImage) return shell.openPath(filePath);
      try {
        await launchProduct(requestedApplicationId, {
          platform: 'linux',
          env: process.env,
          homeDir: app.getPath('home'),
          appImagePath: filePath
        });
        return '';
      } catch (error) {
        return error.message || 'The verified AppImage could not be started.';
      }
    }
  });

  return {
    ok: result.ok,
    downloaded: result.downloaded,
    verified: result.verified,
    opened: result.opened,
    cancelled: result.cancelled,
    installationConfirmed: false,
    filename: result.filename,
    version: result.version,
    format: result.format,
    minimumOsVersion: installer.minimumOsVersion
  };
});
ipcMain.handle('apps:operation-list', event => {
  if (!senderIsMain(event)) throw new Error('Invalid sender.');
  if (applicationId) throw new Error('Open Brightdesk Office Suite to manage product operations.');
  return productOperationQueue.list();
});

ipcMain.handle('apps:operation-enqueue', async (event, request) => {
  if (!senderIsMain(event)) throw new Error('Invalid sender.');
  if (applicationId) throw new Error('Open Brightdesk Office Suite to manage product operations.');
  if (!request || typeof request !== 'object' || Array.isArray(request)
    || Object.keys(request).some(key => !['productId', 'operation', 'format'].includes(key))) {
    throw new TypeError('A valid Brightdesk product operation request is required.');
  }
  const { productId, operation, format = null } = request;
  if (!supportedApplications.has(productId)) {
    throw new Error('Only the ten approved Brightdesk products can be queued.');
  }
  if (!['install', 'update', 'uninstall'].includes(operation)) {
    throw new Error('This Brightdesk product operation is not available.');
  }
  if (operation === 'uninstall') {
    if (format !== null) throw new TypeError('Native uninstall operations do not accept an installer format.');
    const installations = await detectProductInstallations({
      platform: process.platform,
      architecture: process.arch,
      homeDir: app.getPath('home'),
      env: process.env,
      verifyAppImage: verifyRegisteredAppImage
    });
    const installation = installations.find(item => item.applicationId === productId);
    resolveProductUninstallPlan(productId, installation, {
      platform: process.platform,
      homeDir: app.getPath('home'),
      env: process.env
    });
    return productOperationQueue.enqueue({ productId, operation: 'uninstall' });
  }
  if (operation === 'update') {
    const candidate = releaseCatalogueClient.getVerifiedInstaller(
      productId,
      process.platform,
      process.arch,
      format
    );
    assertInstallerMinimumOs(candidate);
    const installations = await detectProductInstallations({
      platform: process.platform,
      architecture: process.arch,
      homeDir: app.getPath('home'),
      env: process.env,
      verifyAppImage: verifyRegisteredAppImage
    });
    const installed = installations.find(item => item.applicationId === productId);
    if (installed?.installed !== true || !installed.version) {
      throw new Error('Brightdesk cannot confirm the installed version. Refresh installation status before preparing an update.');
    }
    if (compareStableReleaseVersions(candidate.version, installed.version) !== 1) {
      throw new Error('No newer signed Brightdesk version is available for this product.');
    }
  } else {
    // Resolve signed package metadata before queueing. Confirmed installations
    // must use the update path rather than being presented with a fresh install.
    const candidate = releaseCatalogueClient.getVerifiedInstaller(
      productId,
      process.platform,
      process.arch,
      format
    );
    assertInstallerMinimumOs(candidate);
    const installations = await detectProductInstallations({
      platform: process.platform,
      architecture: process.arch,
      homeDir: app.getPath('home'),
      env: process.env,
      verifyAppImage: verifyRegisteredAppImage
    });
    const installed = installations.find(item => item.applicationId === productId);
    if (installed?.installed === true) {
      throw new Error('This product is already confirmed as installed. Choose a signed update instead.');
    }
  }
  return productOperationQueue.enqueue({ productId, operation, format });
});

ipcMain.handle('apps:operation-cancel', (event, jobId) => {
  if (!senderIsMain(event)) throw new Error('Invalid sender.');
  if (applicationId) throw new Error('Open Brightdesk Office Suite to manage product operations.');
  if (typeof jobId !== 'string') throw new TypeError('A Brightdesk operation ID is required.');
  const job = productOperationQueue.get(jobId);
  if (job?.operation === 'uninstall' && job.state === 'running') {
    throw new Error('An operating-system uninstall has started. Cancel it in the operating-system confirmation dialog before it begins.');
  }
  return { cancelled: productOperationQueue.cancel(jobId), jobs: productOperationQueue.list() };
});

ipcMain.handle('apps:operation-retry', (event, jobId) => {
  if (!senderIsMain(event)) throw new Error('Invalid sender.');
  if (applicationId) throw new Error('Open Brightdesk Office Suite to manage product operations.');
  if (typeof jobId !== 'string') throw new TypeError('A Brightdesk operation ID is required.');
  return productOperationQueue.retry(jobId);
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
  try {
    const existing = await fs.readFile(defaultPath);
    if (!crypto.timingSafeEqual(crypto.createHash('sha256').update(existing).digest(), crypto.createHash('sha256').update(bytes).digest())) {
      throw new Error('The installed default language pack has been changed. Brightdesk will not replace or accept modified language resources. Reinstall the official application package to restore it.');
    }
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    await fs.writeFile(defaultPath, bytes, { flag: 'wx', mode: 0o444 });
  }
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
      const [installedBytes, bundled] = await Promise.all([fs.readFile(target), readBundledLanguagePack(metadata.code)]);
      const actualHash = crypto.createHash('sha256').update(installedBytes).digest();
      const bundledHash = crypto.createHash('sha256').update(bundled.bytes).digest();
      if (!crypto.timingSafeEqual(actualHash, bundledHash)) {
        console.warn(`Ignoring modified language pack ${metadata.code}; only unmodified Brightdesk catalogue resources are accepted.`);
        continue;
      }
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

ipcMain.handle('languages:set-proofing', async (event, code) => {
  if (!senderIsMain(event)) throw new Error('Invalid sender.');
  const packs = await readInstalledLanguagePacks();
  const pack = packs.find(item => item.code === code || (item.proofingCode && item.proofingCode === code));
  if (!pack) throw new Error('Install this language pack before selecting it for proofing.');
  if (process.platform === 'darwin') return { ok: true, usesNativeMacSpellChecker: true, supported: true };
  const session = event.sender.session;
  const proofingCode = pack.proofingCode || pack.code;
  const available = session.availableSpellCheckerLanguages || [];
  if (!available.includes(proofingCode)) return { ok: false, supported: false, available };
  session.setSpellCheckerLanguages([proofingCode]);
  return { ok: true, supported: true, code: proofingCode };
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
    sendUpdateState({ status: 'manual', message: 'Automatic update checks are off. You can still check manually when you want.' });
    return;
  }
  updateCheckTimeout = setTimeout(() => checkForUpdates({ quiet: true, force: true }), 12000);
  updateCheckInterval = setInterval(() => checkForUpdates({ quiet: true, force: true }), 6 * 60 * 60 * 1000);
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
    Object.assign(autoUpdater, getUpdaterPreferences());
    autoUpdater.allowUnverifiedLinuxPackages = false;
    autoUpdater.on('checking-for-update', () => sendUpdateState({ status: 'checking', message: 'Checking for updates…' }));
    autoUpdater.on('update-available', info => sendUpdateState({ status: 'available', message: `Brightdesk ${info.version} is available to download.` }));
    autoUpdater.on('update-not-available', () => sendUpdateState({ status: 'current', message: 'Brightdesk is up to date.' }));
    autoUpdater.on('download-progress', p => sendUpdateState({ status: 'downloading', message: `Downloading update: ${Math.round(p.percent)}%` }));
    autoUpdater.on('update-downloaded', info => sendUpdateState({ status: 'downloaded', message: `Brightdesk ${info.version} has downloaded and is ready to install when you are ready.` }));
    autoUpdater.on('error', err => sendUpdateState({ status: 'error', message: err.message || 'Update check failed.' }));
    configureAutomaticUpdateChecks(settings.autoCheck !== false);
  } catch (error) { sendUpdateState({ status: 'unavailable', message: 'Update service is not configured in this build.' }); }
}

ipcMain.handle('file:open', async event => {
  if (!senderIsMain(event)) throw new Error('Invalid sender.');
  const result = await dialog.showOpenDialog(BrowserWindow.fromWebContents(event.sender), {
    properties: ['openFile'],
    filters: [{ name: 'Office files', extensions: ['docx','xlsx','xlsm','csv','tsv','pptx','txt','md','html','bdesk'] }, { name: 'All files', extensions: ['*'] }]
  });
  if (result.canceled || !result.filePaths[0]) return null;
  return openOfficeFile(result.filePaths[0]);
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
  await exportOfficeFile(payload, filePath);
  return { canceled: false, filePath };
});
ipcMain.handle('project:save', async (event, project) => {
  if (!senderIsMain(event)) throw new Error('Invalid sender.');
  const result = await dialog.showSaveDialog(BrowserWindow.fromWebContents(event.sender), { defaultPath: cleanFileName(project?.title || 'Brightdesk project') + '.bdesk', filters: [{ name: 'Brightdesk project', extensions: ['bdesk'] }] });
  if (result.canceled || !result.filePath) return { canceled: true };
  const filePath = ensureExtension(result.filePath, 'bdesk');
  await exportOfficeFile({ project }, filePath); return { canceled: false, filePath };
});
ipcMain.handle('project:open', async event => {
  if (!senderIsMain(event)) throw new Error('Invalid sender.');
  const result = await dialog.showOpenDialog(BrowserWindow.fromWebContents(event.sender), { properties: ['openFile'], filters: [{ name: 'Brightdesk project', extensions: ['bdesk'] }] });
  if (result.canceled || !result.filePaths[0]) return null;
  return openOfficeFile(result.filePaths[0]);
});
ipcMain.handle('file:pdf', async (event, payload) => {
  if (!senderIsMain(event)) throw new Error('Invalid sender.');
  const result = await dialog.showSaveDialog(BrowserWindow.fromWebContents(event.sender), { defaultPath: cleanFileName(payload?.title || 'Brightdesk document') + '.pdf', filters: [{ name: 'PDF document', extensions: ['pdf'] }] });
  if (result.canceled || !result.filePath) return { canceled: true };
  const filePath = ensureExtension(result.filePath, 'pdf');
  const pdf = await event.sender.printToPDF({ printBackground: true, pageSize: 'A4', margins: { top: 0.55, bottom: 0.55, left: 0.6, right: 0.6 } });
  await fs.writeFile(filePath, pdf); return { canceled: false, filePath };
});
ipcMain.handle('updates:check', async event => { if (!senderIsMain(event)) throw new Error('Invalid sender.'); return checkForUpdates({ force: true }); });
ipcMain.handle('updates:download', async event => { if (!senderIsMain(event)) throw new Error('Invalid sender.'); if (!autoUpdater) return { ok: false }; await autoUpdater.downloadUpdate(); return { ok: true }; });
ipcMain.handle('updates:install', async event => { if (!senderIsMain(event)) throw new Error('Invalid sender.'); if (!autoUpdater) return { ok: false }; autoUpdater.quitAndInstall(); return { ok: true }; });
ipcMain.handle('updates:settings', async event => { if (!senderIsMain(event)) throw new Error('Invalid sender.'); return readUpdateSettings(); });
ipcMain.handle('updates:set-settings', async (event, payload) => {
  if (!senderIsMain(event)) throw new Error('Invalid sender.');
  const settings = await writeUpdateSettings(payload);
  configureAutomaticUpdateChecks(settings.autoCheck);
  if (autoUpdater) {
    Object.assign(autoUpdater, getUpdaterPreferences());
  }
  return settings;
});
ipcMain.handle('release-catalogue:check', async event => {
  if (!senderIsMain(event)) throw new Error('Invalid sender.');
  try {
    const result = await releaseCatalogueClient.checkForLatestRelease();
    const state = {
      status: result.status,
      accepted: result.accepted === true,
      reason: result.reason || null,
      message: result.message || null,
      releaseVersion: result.releaseVersion || null,
      updateAvailable: result.updateAvailable === true,
      repositoryCount: result.repositoryCount || 0,
      artifactCount: result.artifactCount || 0,
      products: Array.isArray(result.products) ? result.products : []
    };
    BrowserWindow.getAllWindows().forEach(window => {
      if (!window.isDestroyed()) window.webContents.send('release-catalogue:state', state);
    });
    return state;
  } catch (error) {
    const state = {
      status: 'error',
      accepted: false,
      reason: error.code || 'release-catalogue-check-failed',
      message: error.message || 'The signed Brightdesk release catalogue could not be checked.'
    };
    BrowserWindow.getAllWindows().forEach(window => {
      if (!window.isDestroyed()) window.webContents.send('release-catalogue:state', state);
    });
    return state;
  }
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
  Menu.setApplicationMenu(null);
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
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });

