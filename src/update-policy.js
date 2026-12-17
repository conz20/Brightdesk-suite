"use strict";

// manual: nothing is checked, downloaded or installed until the person presses a button.
// automatic: the Suite checks and downloads its own update, and installs it when the Suite closes.
const UPDATE_MODES = Object.freeze(["manual", "automatic"]);
const DEFAULT_UPDATE_SETTINGS = Object.freeze({ mode: "manual" });

function normalizeUpdateSettings(settings) {
  // Earlier versions stored autoCheck, autoDownload and autoInstall. None of them was permission to
  // install by itself, so only a saved mode can switch automatic updates on.
  return {
    mode: UPDATE_MODES.includes(settings?.mode)
      ? settings.mode
      : DEFAULT_UPDATE_SETTINGS.mode,
  };
}

function getUpdaterPreferences(settings) {
  const automatic = normalizeUpdateSettings(settings).mode === "automatic";
  return Object.freeze({
    autoDownload: automatic,
    autoInstallOnAppQuit: automatic,
  });
}

module.exports = {
  DEFAULT_UPDATE_SETTINGS,
  normalizeUpdateSettings,
  getUpdaterPreferences,
};
