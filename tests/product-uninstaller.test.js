'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { resolveProductUninstallPlan } = require('../src/product-uninstaller');

function installation(applicationId, values = {}) {
  return {
    applicationId,
    name: 'Brightdesk ' + applicationId,
    installed: true,
    ...values
  };
}

test('Windows uninstall requires the exact Brightdesk NSIS uninstaller in its install folder', () => {
  const plan = resolveProductUninstallPlan('pages', installation('pages', {
    source: 'windows-uninstall-registry',
    installLocation: 'C:\\Program Files\\Brightdesk Pages',
    uninstallerPath: 'C:\\Program Files\\Brightdesk Pages\\Uninstall Brightdesk Pages.exe'
  }), { platform: 'win32' });
  assert.equal(plan.action, 'run-windows-uninstaller');
  assert.equal(plan.removesUserData, false);

  for (const changed of [
    { uninstallerPath: 'C:\\Program Files\\Other\\uninstall.exe' },
    { uninstallerPath: 'C:\\Users\\Public\\uninstall.exe' },
    { source: 'windows-shortcut' }
  ]) {
    assert.throws(() => resolveProductUninstallPlan('pages', installation('pages', {
      source: 'windows-uninstall-registry',
      installLocation: 'C:\\Program Files\\Brightdesk Pages',
      uninstallerPath: 'C:\\Program Files\\Brightdesk Pages\\Uninstall Brightdesk Pages.exe',
      ...changed
    }), { platform: 'win32' }), /cannot verify|does not match/i);
  }
});

test('macOS uninstall moves only the exact Brightdesk app bundle from Applications', () => {
  const plan = resolveProductUninstallPlan('pages', installation('pages', {
    source: 'macos-app-bundle',
    installLocation: '/Applications/Brightdesk Pages.app'
  }), { platform: 'darwin', homeDir: '/Users/example' });
  assert.equal(plan.action, 'move-macos-app-bundle-to-trash');
  assert.equal(plan.bundleId, 'org.brightdesk.pages');
  assert.equal(plan.removesUserData, false);

  assert.throws(() => resolveProductUninstallPlan('pages', installation('pages', {
    source: 'macos-app-bundle',
    installLocation: '/Users/example/Documents/Brightdesk Pages.app'
  }), { platform: 'darwin', homeDir: '/Users/example' }), /Applications or your user Applications/i);
});

test('Linux DEB uninstall uses the canonical customer-facing package slug for every product', () => {
  const packages = {
    pages: 'brightdesk-pages',
    sheets: 'brightdesk-sheets',
    slides: 'brightdesk-decks',
    notes: 'brightdesk-notes',
    database: 'brightdesk-database',
    forms: 'brightdesk-forms',
    lists: 'brightdesk-lists',
    planner: 'brightdesk-planner',
    todo: 'brightdesk-to-do',
    loop: 'brightdesk-workspace'
  };
  for (const [applicationId, packageName] of Object.entries(packages)) {
    const plan = resolveProductUninstallPlan(applicationId, installation(applicationId, {
      source: 'dpkg-deb-package',
      packageName
    }), { platform: 'linux', homeDir: '/home/example' });
    assert.equal(plan.packageName, packageName, applicationId);
  }
});

test('Linux DEB uninstall targets only the fixed Brightdesk package name', () => {
  const plan = resolveProductUninstallPlan('pages', installation('pages', {
    source: 'dpkg-deb-package',
    packageName: 'brightdesk-pages'
  }), { platform: 'linux', homeDir: '/home/example' });
  assert.equal(plan.action, 'remove-linux-deb-package');
  assert.equal(plan.packageName, 'brightdesk-pages');
  assert.equal(plan.removesUserData, false);

  assert.throws(() => resolveProductUninstallPlan('pages', installation('pages', {
    source: 'dpkg-deb-package',
    packageName: 'other-package'
  }), { platform: 'linux', homeDir: '/home/example' }), /does not match/i);
});

test('portable AppImage uninstall is limited to user-owned AppImages and user desktop entries', () => {
  const plan = resolveProductUninstallPlan('pages', installation('pages', {
    source: 'linux-appimage-desktop-entry',
    installLocation: '/home/example/Applications/Brightdesk-Pages.AppImage',
    desktopFile: '/home/example/.local/share/applications/org.brightdesk.pages.desktop'
  }), { platform: 'linux', homeDir: '/home/example', env: {} });
  assert.equal(plan.action, 'move-linux-appimage-to-trash');
  assert.equal(plan.removesUserData, false);

  assert.throws(() => resolveProductUninstallPlan('pages', installation('pages', {
    source: 'linux-appimage-desktop-entry',
    installLocation: '/opt/Brightdesk-Pages.AppImage',
    desktopFile: '/usr/share/applications/org.brightdesk.pages.desktop'
  }), { platform: 'linux', homeDir: '/home/example', env: {} }), /user-owned/i);
});

test('rejects unknown products, unconfirmed installations and unsupported source types', () => {
  assert.throws(() => resolveProductUninstallPlan('brightdesk-ai', installation('brightdesk-ai')), /approved Brightdesk product/i);
  assert.throws(() => resolveProductUninstallPlan('pages', installation('pages', { installed: null })), /cannot confirm/i);
  assert.throws(() => resolveProductUninstallPlan('pages', installation('pages', {
    source: 'unsupported'
  }), { platform: 'linux' }), /only uninstall/i);
});
