'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');

test('the main process queues only the ten approved install, update and uninstall operations', () => {
  const main = read('src/main.js');
  assert.match(main, /createProductOperationQueue\(\{/);
  assert.match(main, /maxConcurrent:\s*2/);
  assert.match(main, /supportedApplications\.has\(productId\)/);
  assert.match(main, /!\['install', 'update', 'uninstall'\]\.includes\(operation\)/);
  assert.match(main, /getVerifiedInstaller\(/);
  assert.match(main, /assertMinimumOsCompatibility/);
  assert.match(main, /process\.getSystemVersion\(\)/);
  assert.match(main, /assertInstallerMinimumOs\(installer\)/);
  assert.match(main, /downloadVerifiedInstaller\(\{[\s\S]*?signal,[\s\S]*?onProgress:/);
  assert.match(main, /executeNativeProductUninstall/);
  assert.match(main, /resolveProductUninstallPlan/);
  assert.match(main, /Repair is not enabled until its data-preserving platform recovery handler is available/);
});

test('signed minimum OS requirements are enforced before package downloads and OS hand-off', () => {
  const main = read('src/main.js');
  const trust = read('src/release-manifest-trust.js');
  const catalogue = read('src/release-catalogue-client.js');
  const downloader = read('src/release-installer-download.js');
  assert.ok(trust.includes('minimumOsVersion'));
  assert.ok(catalogue.includes('minimumOsVersion: artifact.minimumOsVersion'));
  assert.ok(downloader.includes('parseVersionParts(installer.minimumOsVersion)'));
  assert.ok(main.includes('process.getSystemVersion()'));
  assert.ok(main.includes('assertMinimumOsCompatibility'));
  assert.ok(main.includes('assertInstallerMinimumOs(installer)'));
  assert.ok(main.includes('minimumOsVersion: downloaded.minimumOsVersion'));
});;

test('native uninstall is confirmed, revalidated and checked again after OS removal', () => {
  const main = read('src/main.js');
  const helperStart = main.indexOf('async function executeNativeProductUninstall');
  const helperEnd = main.indexOf('const productOperationQueue', helperStart);
  const helper = main.slice(helperStart, helperEnd);
  assert.ok(helper.includes('resolveProductUninstallPlan'));
  assert.ok(helper.includes("buttons: ['Uninstall application', 'Cancel']"));
  assert.ok(helper.includes('defaultId: 1'));
  assert.ok(helper.includes('cancelId: 1'));
  assert.ok(helper.includes('BRIGHTDESK_USER_CANCELLED'));
  assert.ok(helper.includes('JSON.stringify(refreshedPlan) !== JSON.stringify(plan)'));
  assert.ok(helper.indexOf('executeProductUninstallPlan(plan') > helper.indexOf('dialog.showMessageBox'));
  assert.ok(helper.indexOf('detectProductInstallations({', helper.indexOf('executeProductUninstallPlan(plan')) > 0);
  assert.ok(helper.includes('const uninstalled = remaining?.installed === false'));
  assert.ok(helper.includes('const registeredPathRemoved = result.registeredPathRemoved === true'));
  assert.ok(helper.includes('if (!uninstalled && !packageRemoved && !registeredPathRemoved)'));
  assert.ok(helper.includes('userDataPreserved: true'));
});

test('Apps exposes standalone uninstall separately from Suite workspace removal', () => {
  const app = read('src/app.js');
  assert.ok(app.includes("const canUninstallStandalone = osInstallation?.installed === true"));
  assert.ok(app.includes("uninstall.textContent = isPortableAppImage ? 'Remove AppImage' : 'Uninstall from device'"));
  assert.ok(app.includes("enqueueProductOperation({ productId: item.id, operation: 'uninstall' })"));
  assert.ok(app.includes("action.addEventListener('click', () => toggleAppInstall(item.id))"));
  assert.ok(app.includes('job.result?.uninstalled === true'));
});

test('standalone uninstall is preflighted, confirmed, revalidated and verified after removal', () => {
  const main = read('src/main.js');
  const app = read('src/app.js');
  const uninstaller = read('src/product-uninstaller.js');
  const executor = read('src/product-uninstall-executor.js');
  const enqueue = main.slice(main.indexOf("ipcMain.handle('apps:operation-enqueue'"), main.indexOf("ipcMain.handle('apps:operation-cancel'"));
  const helperStart = main.indexOf('async function executeNativeProductUninstall');
  const helperEnd = main.indexOf('const productOperationQueue', helperStart);
  const helper = main.slice(helperStart, helperEnd);

  assert.ok(enqueue.includes("['install', 'update', 'uninstall']"));
  assert.ok(enqueue.includes('resolveProductUninstallPlan'));
  assert.ok(helper.includes("buttons: ['Uninstall application', 'Cancel']"));
  assert.ok(helper.includes('defaultId: 1'));
  assert.ok(helper.includes('cancelId: 1'));
  assert.ok(helper.includes('BRIGHTDESK_USER_CANCELLED'));
  assert.ok(helper.includes('JSON.stringify(refreshedPlan) !== JSON.stringify(plan)'));
  assert.ok(helper.indexOf('executeProductUninstallPlan(plan') > helper.indexOf('dialog.showMessageBox'));
  assert.ok(helper.indexOf('detectProductInstallations({', helper.indexOf('executeProductUninstallPlan(plan')) > 0);
  assert.ok(helper.includes('const uninstalled = remaining?.installed === false'));
  assert.ok(helper.includes('const registeredPathRemoved = result.registeredPathRemoved === true'));
  assert.ok(helper.includes('if (!uninstalled && !packageRemoved && !registeredPathRemoved)'));
  assert.ok(helper.includes('userDataPreserved: true'));
  assert.ok(uninstaller.includes('bundleId: product.bundleId'));
  assert.ok(executor.includes('/usr/bin/dpkg'));
  assert.ok(executor.includes('shell: false'));
  assert.ok(app.includes("operation: 'uninstall'"));
  assert.ok(app.includes("job.result?.uninstalled === true"));
});

test('native uninstall uses the fixed OS targets and never the Suite workspace removal action', () => {
  const app = read('src/app.js');
  const plan = read('src/product-uninstaller.js');
  assert.ok(app.includes('const canUninstallStandalone = osInstallation?.installed === true'));
  assert.ok(app.includes("uninstall.textContent = isPortableAppImage ? 'Remove AppImage' : 'Uninstall from device'"));
  assert.ok(app.includes("action.addEventListener('click', () => toggleAppInstall(item.id))"));
  assert.ok(plan.includes('const expectedPackage = product.linuxPackageName'));
  assert.ok(plan.includes('remove-linux-deb-package'));
  assert.ok(plan.includes('move-macos-app-bundle-to-trash'));
  assert.ok(plan.includes('move-linux-appimage-to-trash'));
  assert.ok(plan.includes('run-windows-uninstaller'));
});

test('running OS uninstall cannot be cancelled through the queue IPC', () => {
  const main = read('src/main.js');
  const app = read('src/app.js');
  assert.match(main, /job\?\.operation === 'uninstall' && job\.state === 'running'/);
  assert.match(main, /An operating-system uninstall has started/);
  assert.match(app, /job\.state === 'running' && job\.operation !== 'uninstall'/);
});

test('queue state changes are delivered through authorised Suite renderer windows only', () => {
  const main = read('src/main.js');
  assert.match(main, /if \(!senderIsMain\(event\)\) throw new Error\('Invalid sender\.'\)/);
  assert.match(main, /for \(const contents of authorizedApplicationWindows\)/);
  assert.match(main, /contents\.send\('apps:operation-state', \{ jobs \}\)/);
  assert.match(main, /apps:operation-enqueue/);
  assert.match(main, /apps:operation-cancel/);
  assert.match(main, /apps:operation-retry/);
  assert.match(main, /apps:operation-list/);
});

test('the isolated preload exposes only fixed product-operation controls and state events', () => {
  const preload = read('src/preload.js');
  assert.match(preload, /enqueueProductOperation:\s*request\s*=>\s*ipcRenderer\.invoke\('apps:operation-enqueue',\s*request\)/);
  assert.match(preload, /cancelProductOperation:\s*jobId\s*=>\s*ipcRenderer\.invoke\('apps:operation-cancel',\s*jobId\)/);
  assert.match(preload, /retryProductOperation:\s*jobId\s*=>\s*ipcRenderer\.invoke\('apps:operation-retry',\s*jobId\)/);
  assert.match(preload, /listProductOperations:\s*\(\)\s*=>\s*ipcRenderer\.invoke\('apps:operation-list'\)/);
  assert.match(preload, /onProductOperationState/);
  assert.doesNotMatch(preload, /enqueueProductOperation:\s*\([^)]*(url|filename|sha256|sizeBytes)/i);
});

test('Apps uses the queue for installer preparation, cancellation and retry', () => {
  const app = read('src/app.js');
  assert.match(app, /window\.brightdesk\.enqueueProductOperation\(\{/);
  assert.match(app, /window\.brightdesk\.cancelProductOperation\(job\.id\)/);
  assert.match(app, /window\.brightdesk\.retryProductOperation\(job\.id\)/);
  assert.match(app, /window\.brightdesk\.listProductOperations\(\)/);
  assert.match(app, /onProductOperationState/);
  assert.match(app, /product-operation-panel/);
  assert.doesNotMatch(app, /window\.brightdesk\.downloadProductInstaller\(/);
});

test('Update All reviews signed versions, package formats and minimum OS before customer approval', () => {
  const app = read('src/app.js');
  const client = read('src/release-catalogue-client.js');
  assert.match(app, /function prepareAllSignedUpdates\(\)/);
  assert.match(app, /window\.confirm\(/);
  assert.match(app, /Review these signed Brightdesk updates before queuing them/);
  assert.match(app, /installedVersion \+ ' → ' \+ signedProduct\.version/);
  assert.match(app, /signedArtifact\.minimumOsVersion/);
  assert.match(app, /platformFormat\.label/);
  assert.match(app, /It will not install or restart these apps/);
  assert.match(app, /operation:\s*'update'/);
  assert.match(app, /queue-all-updates/);
  assert.match(client, /applicationId:/);
  assert.match(client, /minimumOsVersion: artifact\.minimumOsVersion/);
});

test('opening a queued package remains a separate confirmed OS hand-off', () => {
  const app = read('src/app.js');
  const main = read('src/main.js');
  assert.match(app, /window\.brightdesk\.openProductInstaller\(job\.productId,\s*job\.result\.format\)/);
  assert.match(app, /installation is not yet confirmed/);
  assert.match(main, /openVerifiedInstaller\(\{/);
  assert.match(main, /dialog\.showMessageBox\(target/);
  assert.match(main, /assertInstallerMinimumOs\(installer\)/);
  assert.match(main, /installationConfirmed:\s*false/);
});

test('direct download and installer-open IPC recheck the signed OS baseline', () => {
  const main = read('src/main.js');
  const download = main.slice(
    main.indexOf("ipcMain.handle('apps:download-installer'"),
    main.indexOf("ipcMain.handle('apps:open-installer'")
  );
  const open = main.slice(
    main.indexOf("ipcMain.handle('apps:open-installer'"),
    main.indexOf("ipcMain.handle('apps:operation-list'")
  );
  assert.ok(download.indexOf('assertInstallerMinimumOs(installer)') >= 0);
  assert.ok(download.indexOf('assertInstallerMinimumOs(installer)') < download.indexOf('downloadVerifiedInstaller({'));
  assert.ok(open.indexOf('assertInstallerMinimumOs(installer)') >= 0);
  assert.ok(open.indexOf('assertInstallerMinimumOs(installer)') < open.indexOf('openVerifiedInstaller({'));
});

test('operation history remains local, bounded and excludes installer file paths', () => {
  const main = read('src/main.js');
  const history = require('../src/product-operation-history');
  assert.match(main, /app\.getPath\('userData'\), 'product-operation-history\.json'/);
  assert.match(main, /readProductOperationHistory/);
  assert.match(main, /writeProductOperationHistory/);
  assert.equal(history.MAX_HISTORY_ITEMS, 50);
  const saved = history.sanitiseHistoryItem({
    id: 'brightdesk-operation-test',
    productId: 'pages',
    operation: 'install',
    state: 'completed',
    result: { verified: true, filePath: '/private/installer.exe', filename: 'Brightdesk-Pages.exe' }
  });
  assert.equal(Object.hasOwn(saved.result, 'filePath'), false);
  assert.equal(saved.result.filename, 'Brightdesk-Pages.exe');
});

test('Apps can verify an opened installer against a fresh operating-system installation record', () => {
  const app = read('src/app.js');
  const html = read('src/index.html');
  assert.match(app, /getProductOperationInstallConfirmation\(job, installation\)/);
  assert.match(app, /Check installation/);
  assert.match(app, /refreshInstalledProductStates\(\{ rerender: false \}\)/);
  assert.match(app, /installationConfirmation === 'confirmed'/);
  assert.match(app, /installationConfirmation === 'different-version'/);
  assert.match(app, /installation is not yet confirmed/);
  assert.match(html, /product-operation-install-confirmation\.js/);
});

test('an installer hand-off never claims completion without an exact version match', () => {
  const app = read('src/app.js');
  assert.match(app, /The operating system reports Brightdesk .* matches this signed package/);
  assert.match(app, /does not match this signed package/);
  assert.match(app, /Brightdesk cannot confirm that this package was installed/);
  assert.match(app, /finish the operating-system installer, then check again/i);
});

test('portable AppImage checks report registration instead of claiming an OS installation', () => {
  const app = read('src/app.js');
  assert.match(app, /Check AppImage registration/);
  assert.match(app, /different-installation-type/);
  assert.match(app, /Running an AppImage does not install or register a desktop application/);
  assert.match(app, /does not register this portable AppImage/);
});

test('installation completion requires the native record type expected by the signed installer format', () => {
  const helper = read('src/product-operation-install-confirmation.js');
  assert.match(helper, /nsis:\s*'windows-uninstall-registry'/);
  assert.match(helper, /pkg:\s*'macos-app-bundle'/);
  assert.match(helper, /deb:\s*'dpkg-deb-package'/);
  assert.match(helper, /appimage:\s*'linux-appimage-desktop-entry'/);
  assert.match(helper, /expectedInstallationSource/);
  const app = read('src/app.js');
  assert.match(app, /different package type/);
});

test('signed minimum OS is checked before every installer download and hand-off', () => {
  const main = read('src/main.js');
  assert.ok(main.includes('function assertInstallerMinimumOs(installer)'));
  assert.ok(main.includes('process.getSystemVersion()'));

  const queue = main.slice(main.indexOf('execute: async'), main.indexOf('onChange:', main.indexOf('execute: async')));
  assert.ok(queue.indexOf('assertInstallerMinimumOs(installer)') < queue.indexOf('downloadVerifiedInstaller('));

  const directDownload = main.slice(main.indexOf("ipcMain.handle('apps:download-installer'"), main.indexOf("ipcMain.handle('apps:open-installer'"));
  assert.ok(directDownload.indexOf('assertInstallerMinimumOs(installer)') < directDownload.indexOf('downloadVerifiedInstaller('));

  const openInstaller = main.slice(main.indexOf("ipcMain.handle('apps:open-installer'"), main.indexOf("ipcMain.handle('apps:operation-list'"));
  assert.ok(openInstaller.indexOf('assertInstallerMinimumOs(installer)') < openInstaller.indexOf('openVerifiedInstaller('));

  const enqueue = main.slice(main.indexOf("ipcMain.handle('apps:operation-enqueue'"), main.indexOf("ipcMain.handle('apps:operation-cancel'"));
  assert.ok(enqueue.includes('assertInstallerMinimumOs(candidate)'));
});

test('standalone AppImage uninstall verifies the exact registered desktop entry and removed paths', () => {
  const main = read('src/main.js');
  const executor = read('src/product-uninstall-executor.js');
  assert.match(executor, /registeredPathRemoved:\s*true/);
  assert.match(executor, /assertPathIsAbsent\(fileSystem, plan\.installLocation, 'AppImage'\)/);
  assert.match(executor, /assertPathIsAbsent\(fileSystem, temporaryDesktopPath, 'temporary desktop registration'\)/);
  assert.match(executor, /desktop\.execPath/);
  assert.match(executor, /The Brightdesk desktop entry does not point to the registered AppImage/);
  assert.match(main, /registeredPathRemoved = result\.registeredPathRemoved === true/);
  assert.match(main, /!uninstalled && !packageRemoved && !registeredPathRemoved/);
});

test('Linux DEB uninstall verifies the exact package removal without purging data', () => {
  const main = read('src/main.js');
  const executor = read('src/product-uninstall-executor.js');
  assert.match(main, /function queryDebPackageRemoval\(packageName\)/);
  assert.match(main, /childExecFile\('dpkg-query'/);
  assert.match(main, /parseDpkgPackageStatus\(stdout\)/);
  assert.match(main, /packageRemoved = true/);
  assert.match(executor, /'--remove'/);
  assert.doesNotMatch(executor, /'--purge'/);
  assert.match(executor, /shell:\s*false/);
});

test('App Manager does not label a removed AppImage registration as a complete device uninstall', () => {
  const app = read('src/app.js');
  const renderStart = app.indexOf('function renderProductOperationQueue');
  const renderEnd = app.indexOf('function prepareAllSignedUpdates', renderStart);
  const render = app.slice(renderStart, renderEnd);
  assert.ok(render.indexOf("job.result?.registeredPathRemoved === true") < render.indexOf("job.result?.uninstalled === true"));
  assert.ok(render.includes('Registered application removed · other copies unconfirmed'));
  assert.ok(render.includes('could not rule out another unregistered copy'));
  assert.ok(render.includes('DEB package removed · other copies unconfirmed'));
});
