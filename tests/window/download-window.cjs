"use strict";

// Opens the real Suite window and presses its download buttons: Install, Cancel, Try again and Open installer.
// The key is made for this run and never saved, the internet is a stand-in inside this program, and the
// installer is random bytes that are never run. Nothing real is fetched, installed or opened.
//
// usage: electron tests/window/download-window.cjs --pictures=<folder>

const { app, BrowserWindow, nativeTheme, shell } = require("electron");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const crypto = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const root = path.resolve(__dirname, "..", "..");
const pictures = path.resolve(
  app.commandLine.getSwitchValue("pictures") || "download-window-pictures",
);
const home = fs.mkdtempSync(path.join(os.tmpdir(), "brightdesk-window-"));
const installers = path.join(home, "installers");
app.setPath("userData", home);
app.setAppPath(root);
app.commandLine.appendSwitch("lang", "en-US");

const FORMAT = { win32: "nsis", darwin: "pkg", linux: "deb" }[process.platform];
const VERSION = "0.1.0";
const LISTS =
  "https://github.com/conz20/Brightdesk-Resource-Delivery/releases";
const STORAGE = "https://release-assets.githubusercontent.com";
const PIECE = 200_000;
// The Suite's name of an app: its name in the list.
const APPS = { pages: "pages", sheets: "sheets", slides: "decks", notes: "notes" };

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const practice = crypto.generateKeyPairSync("ed25519");
const stranger = crypto.generateKeyPairSync("ed25519");
const installer = crypto.randomBytes(20_000_000);
const damaged = Buffer.from(installer);
damaged[damaged.length - 1] ^= 1;

// How the stand-in internet behaves. The steps below change it.
const internet = {
  online: true,
  signer: practice.privateKey,
  file: installer,
  breakAt: Infinity,
  waiting: false,
  files: {},
  unexpected: [],
  ranges: [],
  sent: 0,
};

async function prepareRelease() {
  const { appPackageFileName } = await import(
    "../../src/resource-delivery/app-packages.mjs"
  );
  const names = Object.fromEntries(
    Object.entries(APPS).map(([id, target]) => [
      id,
      appPackageFileName(target, FORMAT, VERSION),
    ]),
  );
  const list = Buffer.from(
    JSON.stringify({
      schemaVersion: 1,
      keyId: "practice-main",
      sequence: 1,
      issuedAt: new Date(Date.now() - 1000).toISOString(),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      resources: Object.entries(APPS).map(([id, target]) => ({
        id: `app/${target}/${FORMAT}`,
        version: VERSION,
        path: names[id],
        size: installer.length,
        sha256: crypto.createHash("sha256").update(installer).digest("hex"),
        url: `https://github.com/conz20/Brightdesk-${target[0].toUpperCase()}${target.slice(1)}/releases/download/v${VERSION}/${names[id]}`,
      })),
    }),
  );
  internet.files = {
    "brightdesk-list.json": () => list,
    "brightdesk-list.json.sig": () =>
      crypto.sign(null, list, internet.signer).toString("base64"),
  };
  return names;
}

// Sends the installer a piece at a time, so there is time to see the progress and press Cancel.
function slowly(data, signal) {
  let at = 0;
  return new ReadableStream({
    async pull(controller) {
      do await pause(30);
      while (internet.waiting && !signal?.aborted);
      if (signal?.aborted) return controller.error(signal.reason);
      if (at >= internet.breakAt)
        return controller.error(new Error("The connection was lost."));
      if (at >= data.length) return controller.close();
      controller.enqueue(data.subarray(at, at + PIECE));
      at += PIECE;
      internet.sent += 1;
    },
  });
}

function standInInternet(names) {
  globalThis.fetch = async (address, init) => {
    const url = String(address);
    const name = url.split("/").at(-1);
    const moved = (location) =>
      new Response(null, { status: 302, headers: { location } });
    // The Suite's own update check: there is no release yet.
    if (url.startsWith("https://api.github.com/"))
      return new Response("{}", { status: 404 });
    if (!internet.online) throw new TypeError("fetch failed");
    if (url.startsWith(`${LISTS}/latest/download/`))
      return moved(`${LISTS}/download/v1/${name}`);
    if (url.startsWith("https://github.com/conz20/"))
      return moved(`${STORAGE}/${name}`);
    if (url.startsWith(`${STORAGE}/`) && Object.values(names).includes(name)) {
      const range = init?.headers?.Range;
      const all = internet.file;
      const from = Number(range?.match(/\d+/)[0] || 0);
      internet.ranges.push(range);
      return new Response(slowly(all.subarray(from), init?.signal), {
        status: from ? 206 : 200,
        headers: from
          ? { "content-range": `bytes ${from}-${all.length - 1}/${all.length}` }
          : {},
      });
    }
    if (url.startsWith(`${STORAGE}/`) && internet.files[name])
      return new Response(internet.files[name]());
    internet.unexpected.push(url);
    throw new TypeError("fetch failed");
  };
}

const opened = [];
shell.openPath = async (file) => {
  opened.push(file);
  return "";
};
shell.openExternal = async (url) => {
  internet.unexpected.push(`browser: ${url}`);
};

// The Suite is used as it is, except that it trusts the practice key.
const delivery = require("../../src/product-delivery");
const { createProductDelivery, MESSAGES } = delivery;
delivery.createProductDelivery = (options) =>
  createProductDelivery({
    ...options,
    trustedKeys: {
      "practice-main": practice.publicKey.export({
        type: "spki",
        format: "pem",
      }),
    },
  });

let window;
const inWindow = (code) => window.webContents.executeJavaScript(code);
const readCard = (id) =>
  inWindow(`(() => {
    const card = document.querySelector('#app-manager-grid [data-app-id="${id}"]');
    if (!card) return null;
    const box = card.getBoundingClientRect();
    const track = card.querySelector('.app-download-track');
    const inside = [...card.querySelectorAll('button, .app-download, .app-card-message')]
      .filter(item => item.getClientRects().length)
      .every(item => {
        const part = item.getBoundingClientRect();
        return part.left >= box.left - 1 && part.right <= box.right + 1 && part.bottom <= box.bottom + 1;
      });
    return {
      buttons: [...card.querySelectorAll('.app-install-action')].filter(button => !button.disabled).map(button => button.textContent),
      message: card.querySelector('p.app-card-message')?.textContent || '',
      words: card.querySelector('.app-download-line b')?.textContent || '',
      percent: track?.hasAttribute('aria-valuenow') ? Number(track.getAttribute('aria-valuenow')) : null,
      inside
    };
  })()`);
const filesLeft = () =>
  fs.existsSync(installers) ? fs.readdirSync(installers) : [];

async function until(what, check, seconds = 30, id = "pages") {
  const end = Date.now() + seconds * 1000;
  let card;
  while (Date.now() < end) {
    card = await readCard(id);
    if (card && check(card)) {
      assert.ok(card.inside, `${what}: everything fits inside the card`);
      return card;
    }
    await pause(50);
  }
  throw new Error(
    `Timed out waiting for ${what}. The card shows ${JSON.stringify(card)}`,
  );
}

// Presses the button a person would see, and only if it is there.
async function press(label, id = "pages") {
  const pressed = await inWindow(`(() => {
    const button = [...document.querySelectorAll('#app-manager-grid [data-app-id="${id}"] .app-install-action')]
      .find(item => !item.disabled && item.textContent === ${JSON.stringify(label)});
    button?.click();
    return Boolean(button);
  })()`);
  assert.ok(pressed, `The ${label} button of ${id} is there to press`);
}

// On a computer without a graphics card the first picture can fail while the drawing process is still starting.
// Only taking a picture is tried again. The checks of the buttons never are.
async function capture() {
  for (let tries = 1; ; tries += 1) {
    try {
      const image = await window.webContents.capturePage();
      if (!image.isEmpty()) return image;
      throw new Error("The picture is empty.");
    } catch (error) {
      if (tries === 20) throw error;
      console.log(`The picture is tried again: ${error.message}`);
      await pause(500);
    }
  }
}

async function picture(name) {
  for (const theme of ["light", "dark"]) {
    nativeTheme.themeSource = theme;
    await pause(400);
    const image = await capture();
    fs.writeFileSync(
      path.join(pictures, `${process.platform}-${name}-${theme}.png`),
      image.toPNG(),
    );
  }
}

const shows = (label, message) => (card) =>
  card.buttons.length === 1 &&
  card.buttons[0] === label &&
  (message === undefined || card.message === message);

// Windows and macOS show their own warnings only for files that carry this mark.
function checkDownloadMark(file) {
  if (process.platform === "win32")
    assert.match(
      fs.readFileSync(`${file}:Zone.Identifier`, "utf8"),
      /ZoneId=3/,
    );
  if (process.platform === "darwin")
    assert.match(
      execFileSync(
        "/usr/bin/xattr",
        ["-p", "com.apple.quarantine", file],
        { encoding: "utf8" },
      ),
      /^0081;/,
    );
}

// Three apps are asked for together. One is fetched at a time, and every card keeps its own state.
async function useSeveralApps(names, done) {
  const card = (id, what, check) => until(`${id}: ${what}`, check, 30, id);
  const waiting = shows("Cancel", "Waiting for its turn");
  const ready = shows("Open installer", "Checked and ready");
  opened.length = 0;

  await press("Install", "sheets");
  await card("sheets", "progress", (item) => item.percent >= 5);
  // The download waits, so a slow computer cannot finish it before the others are asked for.
  internet.waiting = true;
  for (const id of ["slides", "notes"]) {
    await press("Install", id);
    await card(id, "waiting", waiting);
  }
  await picture("6-waiting");
  done("Several apps can be asked for, and the others wait for their turn");

  await press("Cancel", "slides");
  await card("slides", "taken out", shows("Install", ""));
  await card("notes", "still waiting", waiting);
  await card("sheets", "still going", shows("Cancel"));
  internet.waiting = false;
  done("Cancel takes out only its own app");

  await card("sheets", "ready", ready);
  await card("notes", "its turn", (item) => item.percent >= 5);
  await press("Open installer", "sheets");
  await card("sheets", "opened", shows("Install", MESSAGES.installerOpen));
  await card("notes", "ready", ready);
  assert.ok(
    fs.existsSync(path.join(installers, names.sheets)),
    "an installer that was opened may still be running, so its file stays",
  );
  assert.ok(!fs.existsSync(path.join(installers, names.slides)));
  checkDownloadMark(path.join(installers, names.notes));
  await picture("7-next-ready");
  await press("Open installer", "notes");
  await card("notes", "opened", shows("Install", MESSAGES.installerOpen));
  assert.deepEqual(
    opened,
    [names.sheets, names.notes].map((name) => path.join(installers, name)),
  );
  done("The next app starts by itself, and each finished installer opens");
}

async function useTheButtons(names) {
  const installerName = names.pages;
  const done = (text) => console.log(`PASS ${text}`);

  await until("the Install button", shows("Install"), 60);
  await picture("1-before");

  await press("Install");
  const early = await until("progress", (card) => card.percent >= 5);
  assert.deepEqual(early.buttons, ["Cancel"]);
  assert.match(early.words, /^Downloading \d+%$/);
  await until("more progress", (card) => card.percent > early.percent);
  // The download waits for the pictures, so a slow computer cannot finish it before Cancel.
  internet.waiting = true;
  await picture("2-downloading");
  done("Install shows progress that moves, and a Cancel button");

  await press("Cancel");
  await until("the Install button after Cancel", shows("Install", ""));
  const { sent } = internet;
  await pause(500);
  assert.equal(internet.sent, sent, "nothing more is fetched after Cancel");
  assert.deepEqual(filesLeft(), [], "Cancel leaves no file behind");
  internet.waiting = false;
  done("Cancel stops the download and leaves nothing behind");

  internet.breakAt = 6_000_000;
  await press("Install");
  await until("a lost connection", shows("Try again", MESSAGES.stopped));
  const firstPart = filesLeft();
  assert.equal(firstPart.length, 1, "only the first part is kept");
  assert.match(firstPart[0], /^\.[0-9a-f]{64}\.partial$/);
  await picture("3-stopped");
  done("A lost connection is explained, with a Try again button");
  internet.breakAt = Infinity;

  internet.online = false;
  await press("Try again");
  await until("no internet", shows("Try again", MESSAGES.offline));
  done("No internet is explained");
  internet.online = true;

  internet.signer = stranger.privateKey;
  await press("Try again");
  await until("the wrong seal", shows("Try again", MESSAGES.refused));
  assert.deepEqual(filesLeft(), firstPart, "nothing is fetched for a wrong seal");
  done("A list sealed by someone else is refused");
  internet.signer = practice.privateKey;

  internet.file = damaged;
  await press("Try again");
  await until("a damaged installer", shows("Try again", MESSAGES.stopped));
  assert.deepEqual(filesLeft(), [], "a damaged installer is not kept");
  done("A damaged installer is refused and removed");
  internet.file = installer;

  internet.breakAt = 6_000_000;
  await press("Try again");
  await until("progress again", (card) => card.percent >= 5);
  await until("another lost connection", shows("Try again", MESSAGES.stopped));
  assert.equal(internet.ranges.at(-1), undefined, "it started again");
  internet.breakAt = Infinity;
  await press("Try again");
  await until("Open installer", shows("Open installer", "Checked and ready"));
  const saved = path.join(installers, installerName);
  assert.deepEqual(filesLeft(), [installerName]);
  assert.ok(fs.readFileSync(saved).equals(installer), "the file is complete");
  checkDownloadMark(saved);
  assert.deepEqual(opened, [], "nothing opens before the person chooses it");
  await picture("4-ready");
  assert.equal(internet.ranges.at(-1), "bytes=6000000-");
  done("Try again goes on where it stopped, and the checked installer waits");

  await press("Open installer");
  await until(
    "the installer to open",
    shows("Install", MESSAGES.installerOpen),
  );
  assert.deepEqual(opened, [saved], "the checked file opens, once");
  await picture("5-opened");
  done("Open installer opens the checked file");

  await useSeveralApps(names, done);

  assert.deepEqual(internet.unexpected, [], "nothing else was asked for");
  done("No other address and no browser was used");
}

// A new copy of the Suite shows its Terms first. This goes through them as a person does.
async function openSuite() {
  const showing = (page) =>
    BrowserWindow.getAllWindows().find(
      (item) =>
        item.webContents.getURL().endsWith(`/${page}`) &&
        !item.webContents.isLoading(),
    );
  for (let i = 0; i < 240; i += 1) {
    const suite = showing("index.html");
    if (suite) return suite;
    await showing("terms.html")
      ?.webContents.executeJavaScript(
        "document.getElementById('accept').click()",
      )
      // Accepting closes that window, sometimes before it can answer.
      .catch(() => {});
    await pause(250);
  }
  throw new Error("The Suite window did not open.");
}

function finish(error) {
  if (error) console.error("FAILED", error);
  // The profile is only tidied up. On Windows a file in it can still be in use.
  try {
    fs.rmSync(home, { recursive: true, force: true });
  } catch {}
  app.exit(error ? 1 : 0);
}

async function run() {
  fs.mkdirSync(pictures, { recursive: true });
  const names = await prepareRelease();
  standInInternet(names);
  require("../../src/main.js");
  await app.whenReady();
  window = await openSuite();
  try {
    await useTheButtons(names);
  } catch (error) {
    await picture("failed").catch(() => {});
    throw error;
  }
}

process.on("uncaughtException", finish);
process.on("unhandledRejection", finish);
setTimeout(
  () => finish(new Error("The check took longer than five minutes.")),
  5 * 60 * 1000,
).unref();
run().then(() => finish(), finish);
