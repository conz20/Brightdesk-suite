"use strict";

// Gets the installer of a Brightdesk app through Resource Delivery: a sealed list says which file is
// the right one, and the file is checked before the person can open it.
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
    "Brightdesk could not confirm that this download is safe, so nothing was installed. Try again later.",
  stopped: "The download stopped. Nothing was installed.",
  noSpace:
    "There is not enough free space on this computer for the download. Nothing was installed. Free some space, then try again.",
  busy: "Another download is still going. Try again when it is finished.",
  installerOpen: "The installer is open. Follow its steps to finish.",
});

// The window has these words in every language and finds them by the reason.
const answer = (reason, more = {}) => ({
  opened: false,
  reason,
  message: MESSAGES[reason],
  ...more,
});
const CANCELLED = Object.freeze({ cancelled: true, message: "" });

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

// The bytes that this person can still use on the disk of a folder, or null when the computer does not say.
async function readFreeSpace(folder) {
  try {
    const { bavail, bsize } = await fs.statfs(folder);
    return bavail * bsize;
  } catch {
    return null;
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
  freeSpace = readFreeSpace,
  quietLimitMs = 30_000,
}) {
  const format = INSTALLER_FORMATS[platform];
  const keys = new Map(Object.entries(trustedKeys));
  // The Linux packages are for x64 only. Windows runs x64 programs on ARM, and the Mac ones are universal.
  const isOn =
    keys.size > 0 &&
    Boolean(format) &&
    (platform !== "linux" || arch === "x64");
  // One download at a time. The others wait for their turn in the order they were asked for.
  const downloads = new Map(); // id: AbortController
  let lastTurn = Promise.resolve();
  // The checked installers that wait for the person. id: { list, item }
  const ready = new Map();
  const opening = new Set();
  // Installers that were opened may still be running, so their files stay until the next start of the Suite.
  const openedFiles = new Set();
  // Downloads that were cut off. Their first part stays, so Try again goes on from there. id: file name
  const unfinished = new Map();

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

  async function download(id, list, item, { signal, onProgress }) {
    const { downloadAppPackage, partialDownloadName } =
      await loadResourceDelivery();
    await fs.mkdir(folder, { recursive: true });
    const firstPart = partialDownloadName(item.sha256);
    // This folder belongs to the Suite. It keeps only what is still wanted, so it cannot grow.
    const wanted = new Set([
      item.fileName,
      firstPart,
      ...[...unfinished].filter(([other]) => other !== id).map(([, name]) => name),
      ...openedFiles,
      ...[...ready.values()].map((entry) => entry.item.fileName),
    ]);
    for (const name of await fs.readdir(folder)) {
      if (!wanted.has(name))
        await fs.rm(path.join(folder, name), { recursive: true, force: true });
    }
    const sizeOf = async (name) =>
      (await fs.stat(path.join(folder, name)).catch(() => null))?.size ?? 0;
    const free = (await sizeOf(item.fileName)) ? null : await freeSpace(folder);
    if (free !== null && free < item.size - (await sizeOf(firstPart)))
      throw Object.assign(new Error("Not enough free space."), {
        code: "ENOSPC",
      });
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
      resume: true,
      signal: AbortSignal.any([signal, quiet.signal]),
      onProgress: (progress) => {
        clearTimeout(timer);
        timer = listen();
        onProgress?.(progress);
      },
    };
    try {
      const saved = await downloadAppPackage(list, item.id, options);
      unfinished.delete(id);
      return saved;
    } catch (error) {
      // Someone who cancels does not want it any more.
      if (signal.aborted) {
        unfinished.delete(id);
        await fs.rm(path.join(folder, firstPart), { force: true });
      } else unfinished.set(id, firstPart);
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

  // Fetches and checks the installer. It opens nothing: that is what openInstaller is for.
  // `onWaiting` is called when another app is being fetched first.
  async function install(
    id,
    { installedVersion = null, onProgress, onWaiting } = {},
  ) {
    if (!Object.hasOwn(LIST_NAMES, id))
      throw new Error("Unsupported Brightdesk product.");
    if (downloads.has(id) || opening.has(id)) return answer("busy");
    const mustWait = downloads.size > 0;
    const running = new AbortController();
    const { signal } = running;
    downloads.set(id, running);
    ready.delete(id);
    const before = lastTurn;
    let finished;
    const turn = new Promise((resolve) => (finished = resolve));
    // Someone who cancels while waiting must not let the next one start too early.
    lastTurn = before.then(() => turn);
    try {
      if (mustWait) {
        onWaiting?.();
        await Promise.race([
          before,
          new Promise((resolve) =>
            signal.addEventListener("abort", resolve, { once: true }),
          ),
        ]);
      }
      if (signal.aborted) return CANCELLED;
      let list;
      try {
        list = await readList(signal);
      } catch (error) {
        if (signal.aborted) return CANCELLED;
        if (error.code === "LIST_NOT_PUBLISHED")
          return { opened: false, reason: "unreleased" };
        if (error.code === "LIST_UNREACHABLE") return answer("offline");
        if (error.code === "LIST_REFUSED") return answer("refused");
        throw error;
      }
      const item = findPackage(list, id);
      if (!item) return { opened: false, reason: "unreleased" };
      if (installedVersion && !isNewerVersion(item.version, installedVersion))
        return { opened: false, reason: "latest", version: installedVersion };

      let saved;
      try {
        onProgress?.({ received: 0, total: item.size });
        saved = await download(id, list, item, { signal, onProgress });
      } catch (error) {
        if (signal.aborted) return CANCELLED;
        console.error(`The installer of ${item.fileName} was not used.`, error);
        return answer(error.code === "ENOSPC" ? "noSpace" : "stopped");
      }
      await mark(saved.path, { platform });
      if (signal.aborted) return CANCELLED;
      ready.set(id, { list, item });
      return { ready: true, version: item.version, message: "" };
    } finally {
      downloads.delete(id);
      finished();
    }
  }

  // Stops the download of this app, or takes it out of the queue. The others go on.
  function cancel(id) {
    downloads.get(id)?.abort();
  }

  // Only for an installer that was checked, after the person chose Open installer.
  // `open(file)` answers with an error text or ''.
  async function openInstaller(id, open) {
    if (downloads.has(id) || opening.has(id)) return answer("busy");
    if (!ready.has(id)) return answer("stopped");
    const { list, item } = ready.get(id);
    opening.add(id);
    try {
      const { downloadAppPackage } = await loadResourceDelivery();
      let saved;
      try {
        // The file may have waited a while, so it is checked again. Nothing is fetched here.
        saved = await downloadAppPackage(list, item.id, {
          destination: folder,
          fetchImpl: () => Promise.reject(new Error("The file is gone.")),
        });
      } catch (error) {
        console.error(`The installer ${item.fileName} was not opened.`, error);
        ready.delete(id);
        return answer("stopped");
      }
      const problem = await open(saved.path);
      if (problem) throw new Error(problem);
      openedFiles.add(item.fileName);
      ready.delete(id);
      return answer("installerOpen", { opened: true, version: item.version });
    } finally {
      opening.delete(id);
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

  return Object.freeze({ isOn, install, cancel, openInstaller, findVersions });
}

module.exports = {
  LIST_NAMES,
  LIST_REPOSITORY,
  MESSAGES,
  RELEASE_KEYS,
  createProductDelivery,
  markAsDownloaded,
};
