"use strict";

// manual: the Suite tells the person about a new version and waits.
// automatic: the Suite downloads its own update and installs it when it closes, unless the person said no to that version.
const UPDATE_MODES = Object.freeze(["manual", "automatic"]);
const DEFAULT_UPDATE_SETTINGS = Object.freeze({
  mode: "manual",
  declinedSuiteVersion: null,
});

// The update library adds a lasting random number for each computer to every check. Brightdesk sends no identifiers,
// so every computer sends the same word instead.
const UPDATE_REQUEST_HEADERS = Object.freeze({ "x-user-staging-id": "none" });

function normalizeUpdateSettings(settings) {
  // Earlier versions stored autoCheck, autoDownload and autoInstall. None of them was permission to
  // install by itself, so only a saved mode can switch automatic updates on.
  return {
    mode: UPDATE_MODES.includes(settings?.mode)
      ? settings.mode
      : DEFAULT_UPDATE_SETTINGS.mode,
    declinedSuiteVersion: /^\d+\.\d+\.\d+$/.test(
      settings?.declinedSuiteVersion ?? "",
    )
      ? settings.declinedSuiteVersion
      : null,
  };
}

function mayUpdateByItself(settings, version) {
  const { mode, declinedSuiteVersion } = normalizeUpdateSettings(settings);
  return (
    Boolean(version) && mode === "automatic" && version !== declinedSuiteVersion
  );
}

module.exports = {
  DEFAULT_UPDATE_SETTINGS,
  UPDATE_REQUEST_HEADERS,
  normalizeUpdateSettings,
  mayUpdateByItself,
};
