"use strict";

// Gets the installer of a Brightdesk app through Resource Delivery: a sealed list says which file is
// the right one, and the file is checked before the person is asked to open it.
//
// Switched off until RELEASE_KEYS holds the owner's public keys. While it is empty nothing here is
// used or fetched, and Install and Update open the release page in the browser.

const { execFile } = require("node:child_process");
const fs = require("node:fs/promises");
const path = require("node:path");
const { promisify } = require("node:util");
const { isNewerVersion } = require("./update-notices");

// Key name: public key in PEM form. Put in the main and the spare key together. Never a private key.
const RELEASE_KEYS = Object.freeze({});
// The repository whose newest release holds the sealed list. The owner confirms it before the first release.
const LIST_REPOSITORY = "Brightdesk-Resource-Delivery";
// The Suite's older names for three apps differ from the names in the list.
const LIST_NAMES = Object.freeze({
  pages: "pages",
  sheets: "sheets",
  slides: "decks",
  notes: "notes",
  database: "database",
  forms: "forms",
  lists: "lists",
  planner: "planner",
  todo: "to-do",
  loop: "workspace",
});
const INSTALLER_FORMATS = Object.freeze({
  win32: "nsis",
  darwin: "pkg",
  linux: "deb",
});

const MESSAGES = Object.freeze({
  offline:
    "Brightdesk could not reach the internet. The apps on this computer still work. Try again when you are connected.",
  refused:
    "Brightdesk could not confirm that this download is safe, so nothing was downloaded. Try again later.",
  stopped:
    "The download did not finish or did not pass its check, so nothing was opened. Try again.",
  busy: "Another download is still going. Try again when it is finished.",
  later:
    "The installer is saved. Choose Install or Update again when you are ready.",
  opened: "The installer is open. Follow its steps to finish.",
});

const loadResourceDelivery = () =>
  import("./resource-delivery/app-packages.mjs");

// A browser marks what it downloads, and Windows and macOS show their own warnings because of that
// mark. A file fetched by the Suite must get the same warnings.
async function markAsDownloaded(
  file,
  {
    platform = process.platform,
    run = promisify(execFile),
    now = Date.now(),
  } = {},
) {
  if (platform === "win32")
    await fs.writeFile(
      `${file}:Zone.Identifier`,
      "[ZoneTransfer]\r\nZoneId=3\r\n",
    );
  if (platform === "darwin") {
    const seconds = Math.floor(now / 1000).toString(16);
    await run("/usr/bin/xattr", [
      "-w",
      "com.apple.quarantine",
      `0081;${seconds};Brightdesk Office Suite;`,
      file,
    ]);
  }
}

function createProductDelivery({
  folder,
  stateFile,
  trustedKeys = RELEASE_KEYS,
  platform = process.platform,
  arch = process.arch,
  fetch: request = (...args) => fetch(...args),
  mark = markAsDownloaded,
  quietLimitMs = 30_000,
}) {
  const format = INSTALLER_FORMATS[platform];
  const keys = new Map(Object.entries(trustedKeys));
  // The Linux packages are for x64 only. Windows runs x64 programs on ARM, and the Mac ones are universal.
  const isOn =
    keys.size > 0 &&
    Boolean(format) &&
    (platform !== "linux" || arch === "x64");
  let busy = false;

  // Remembering the last accepted list is what stops an older one from being passed off as new.
  async function readLastAccepted() {
    try {
      const { sequence, manifestSha256 } = JSON.parse(
        await fs.readFile(stateFile, "utf8"),
      );
      return Number.isSafeInteger(sequence) &&
        sequence > 0 &&
        /^[0-9a-f]{64}$/.test(manifestSha256)
        ? { sequence, manifestSha256 }
        : null;
    } catch {
      return null;
    }
  }
  async function saveLastAccepted({ sequence, manifestSha256 }) {
    await fs.mkdir(path.dirname(stateFile), { recursive: true });
    await fs.writeFile(
      `${stateFile}.new`,
      `${JSON.stringify({ sequence, manifestSha256 })}\n`,
      { mode: 0o600 },
    );
    await fs.rename(`${stateFile}.new`, stateFile);
  }
  async function readList(signal) {
    const { fetchAppManifest } = await loadResourceDelivery();
    const list = await fetchAppManifest({
      repository: LIST_REPOSITORY,
      trustedKeys: keys,
      lastAccepted: await readLastAccepted(),
      fetchImpl: request,
      signal,
    });
    await saveLastAccepted(list);
    return list;
  }
  const findPackage = (list, id) =>
    list.packages.find(
      (item) => item.target === LIST_NAMES[id] && item.format === format,
    );

  async function download(list, item, { signal, onProgress }) {
    const { downloadAppPackage } = await loadResourceDelivery();
    await fs.mkdir(folder, { recursive: true });
    // This folder belongs to the Suite and keeps one installer, so it cannot grow.
    for (const name of await fs.readdir(folder)) {
      if (name !== item.fileName)
        await fs.rm(path.join(folder, name), { recursive: true, force: true });
    }
    // A connection that goes quiet has to end by itself.
    const quiet = new AbortController();
    const listen = () =>
      setTimeout(
        () => quiet.abort(new Error("The connection went quiet.")),
        quietLimitMs,
      );
    let timer = listen();
    const options = {
      destination: folder,
      fetchImpl: request,
      signal: signal ? AbortSignal.any([signal, quiet.signal]) : quiet.signal,
      onProgress: (progress) => {
        clearTimeout(timer);
        timer = listen();
        onProgress?.(progress);
      },
    };
    try {
      return await downloadAppPackage(list, item.id, options);
    } catch (error) {
      const saved = path.join(folder, item.fileName);
      if (options.signal.aborted || !(await fs.stat(saved).catch(() => null)))
        throw error;
      // A copy that was saved earlier is damaged. Get it once more.
      await fs.rm(saved, { force: true });
      return await downloadAppPackage(list, item.id, options);
    } finally {
      clearTimeout(timer);
    }
  }

  // `confirm(version)` asks the person. `open(file)` opens the installer and answers with an error text or ''.
  async function install(
    id,
    { installedVersion = null, confirm, open, signal, onProgress },
  ) {
    if (!Object.hasOwn(LIST_NAMES, id))
      throw new Error("Unsupported Brightdesk product.");
    if (busy) return { opened: false, message: MESSAGES.busy };
    busy = true;
    try {
      let list;
      try {
        list = await readList(signal);
      } catch (error) {
        if (signal?.aborted) return { opened: false, message: "" };
        if (error.code === "LIST_NOT_PUBLISHED")
          return { opened: false, reason: "unreleased" };
        if (error.code === "LIST_UNREACHABLE")
          return { opened: false, message: MESSAGES.offline };
        if (error.code === "LIST_REFUSED")
          return { opened: false, message: MESSAGES.refused };
        throw error;
      }
      const item = findPackage(list, id);
      if (!item) return { opened: false, reason: "unreleased" };
      if (installedVersion && !isNewerVersion(item.version, installedVersion))
        return { opened: false, reason: "latest", version: installedVersion };

      let saved;
      try {
        saved = await download(list, item, { signal, onProgress });
      } catch (error) {
        if (signal?.aborted) return { opened: false, message: "" };
        console.error(`The installer of ${item.fileName} was not used.`, error);
        return { opened: false, message: MESSAGES.stopped };
      }
      await mark(saved.path, { platform });
      if (signal?.aborted) return { opened: false, message: "" };
      if (!(await confirm(item.version)))
        return {
          opened: false,
          version: item.version,
          message: MESSAGES.later,
        };
      const problem = await open(saved.path);
      if (problem) throw new Error(problem);
      return { opened: true, version: item.version, message: MESSAGES.opened };
    } finally {
      busy = false;
    }
  }

  // The newest version of every app that this computer can install.
  async function findVersions() {
    let list;
    try {
      list = await readList();
    } catch (error) {
      if (error.code === "LIST_NOT_PUBLISHED") return {};
      throw error;
    }
    return Object.fromEntries(
      Object.keys(LIST_NAMES)
        .map((id) => [id, findPackage(list, id)?.version])
        .filter(([, version]) => version),
    );
  }

  return Object.freeze({ isOn, install, findVersions });
}

module.exports = {
  LIST_NAMES,
  LIST_REPOSITORY,
  MESSAGES,
  RELEASE_KEYS,
  createProductDelivery,
  markAsDownloaded,
};
