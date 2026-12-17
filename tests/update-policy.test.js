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

test("the main process follows the saved mode everywhere, and only automatic mode keeps looking while the Suite is open", () => {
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
  const handler = main.slice(main.indexOf("ipcMain.handle('updates:find'"), main.indexOf("ipcMain.handle('updates:get-suite'"));
  assert.ok(handler.includes("if (reason === 'timer' && (await readUpdateSettings()).mode !== 'automatic') return null;"));
  assert.ok(handler.includes('return findUpdates(app.getVersion());'));
});

test('the choice between Manual and Automatic is inside the bell', () => {
  const html = read('src/index.html');
  const bell = html.slice(html.indexOf('id="notification-panel"'), html.indexOf('id="notification-list"'));
  assert.ok(bell.includes('id="update-settings-panel"'));
  assert.equal(html.split('id="update-settings-panel"').length - 1, 1);
  const ui = read('src/update-settings.js');
  for (const text of ['value="manual"', 'value="automatic"', 'id="update-check-now"']) assert.ok(ui.includes(text), text);
});
