"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {
  DEFAULT_UPDATE_SETTINGS,
  normalizeUpdateSettings,
  getUpdaterPreferences,
} = require("../src/update-policy");

const read = (file) =>
  fs.readFileSync(path.join(__dirname, "..", file), "utf8");

test("updates start in manual mode, and only a known saved mode changes that", () => {
  assert.deepEqual(DEFAULT_UPDATE_SETTINGS, { mode: "manual" });
  assert.ok(Object.isFrozen(DEFAULT_UPDATE_SETTINGS));
  for (const saved of [undefined, null, {}, { mode: "always" }])
    assert.deepEqual(normalizeUpdateSettings(saved), { mode: "manual" });
  assert.deepEqual(normalizeUpdateSettings({ mode: "automatic" }), {
    mode: "automatic",
  });
});

test("settings saved by an earlier version cannot switch on automatic installation", () => {
  assert.deepEqual(
    normalizeUpdateSettings({
      autoCheck: true,
      autoDownload: true,
      autoInstall: true,
    }),
    { mode: "manual" },
  );
});

test("manual mode waits for the person; automatic mode downloads and installs on closing", () => {
  assert.deepEqual(getUpdaterPreferences({ mode: "manual" }), {
    autoDownload: false,
    autoInstallOnAppQuit: false,
  });
  assert.deepEqual(getUpdaterPreferences({ mode: "automatic" }), {
    autoDownload: true,
    autoInstallOnAppQuit: true,
  });
  assert.deepEqual(getUpdaterPreferences(), {
    autoDownload: false,
    autoInstallOnAppQuit: false,
  });
});

test("the main process follows the saved mode everywhere, and manual mode asks nothing over the network", () => {
  const main = read("src/main.js");
  assert.equal(
    main.split("Object.assign(autoUpdater, getUpdaterPreferences(settings))")
      .length - 1,
    2,
  );
  assert.equal(
    main.split("configureAutomaticUpdateChecks(settings.mode === 'automatic')")
      .length - 1,
    2,
  );
  assert.doesNotMatch(
    main,
    /autoUpdater\.auto(Download|InstallOnAppQuit) = true|settings\.autoCheck/,
  );
  const handler = main.slice(
    main.indexOf("ipcMain.handle('products:updates'"),
    main.indexOf("ipcMain.handle('products:get'"),
  );
  assert.ok(
    handler.indexOf(
      "(await readUpdateSettings()).mode !== 'automatic') return",
    ) < handler.indexOf("return findProductUpdates()"),
  );
});

test("update settings offer Manual, Automatic and the three manual steps", () => {
  const ui = read("src/update-settings.js");
  for (const text of [
    'value="manual"',
    'value="automatic"',
    "update-manual-check",
    "update-manual-download",
    "update-manual-install",
  ])
    assert.ok(ui.includes(text), text);
});
