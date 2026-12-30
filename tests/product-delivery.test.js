"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const crypto = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const vm = require("node:vm");
const {
  LIST_NAMES,
  LIST_REPOSITORY,
  MESSAGES,
  RELEASE_KEYS,
  createProductDelivery,
  markAsDownloaded,
} = require("../src/product-delivery");
const { findUpdates } = require("../src/product-manager");
const { PRODUCT_MANIFEST } = require("../src/product-launcher");

const root = path.join(__dirname, "..");
const source = require("../src/resource-delivery/SOURCE.json");
const resourceDelivery = import("../src/resource-delivery/app-packages.mjs");

// A practice key, made for this run only. It is never saved.
const { publicKey, privateKey } = crypto.generateKeyPairSync("ed25519");
const trustedKeys = {
  "practice-main": publicKey.export({ type: "spki", format: "pem" }),
};
const DAY = 24 * 60 * 60 * 1000;
const RELEASES = `https://github.com/conz20/${LIST_REPOSITORY}/releases`;
const STORAGE = "https://release-assets.githubusercontent.com";
const sha256 = (data) => crypto.createHash("sha256").update(data).digest("hex");

/** A GitHub with one release of the list, and the installers that the list names. */
async function github({
  version = "0.1.0",
  sequence = 1,
  apps = ["pages", "sheets"],
  format = "deb",
  contents = (name) => `installer ${name}`,
} = {}) {
  const { appPackageFileName } = await resourceDelivery;
  const files = new Map();
  const resources = apps.map((target) => {
    const name = appPackageFileName(target, format, version);
    const data = Buffer.from(contents(name));
    files.set(name, data);
    const repository = `Brightdesk-${{ "to-do": "To-Do" }[target] || target[0].toUpperCase() + target.slice(1)}`;
    return {
      id: `app/${target}/${format}`,
      version,
      path: name,
      size: data.length,
      sha256: sha256(data),
      url: `https://github.com/conz20/${repository}/releases/download/v${version}/${name}`,
    };
  });
  const list = Buffer.from(
    JSON.stringify({
      schemaVersion: 1,
      keyId: "practice-main",
      sequence,
      resources,
      issuedAt: new Date(Date.now() - 1000).toISOString(),
      expiresAt: new Date(Date.now() + 30 * DAY).toISOString(),
    }),
  );
  files.set("brightdesk-list.json", list);
  files.set(
    "brightdesk-list.json.sig",
    Buffer.from(crypto.sign(null, list, privateKey).toString("base64")),
  );
  const site = { files, asked: [], online: true, answer: null };
  site.fetch = async (url, init) => {
    site.asked.push(url);
    init.signal?.throwIfAborted();
    if (!site.online) throw new TypeError("fetch failed");
    const name = url.split("/").at(-1);
    if (url.startsWith(`${RELEASES}/latest/`))
      return new Response(null, {
        status: 302,
        headers: { location: `${RELEASES}/download/v1/${name}` },
      });
    if (!url.startsWith(STORAGE))
      return new Response(null, {
        status: 302,
        headers: { location: `${STORAGE}/${name}` },
      });
    return site.answer?.(name, init) || new Response(files.get(name));
  };
  site.installersFetched = () =>
    site.asked.filter((url) => url.startsWith(STORAGE) && url.endsWith(".deb"))
      .length;
  return site;
}

function computer(t, site, more = {}) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "brightdesk-delivery-"));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  const folder = path.join(home, "installers");
  const events = [];
  const start = () =>
    createProductDelivery({
      folder,
      stateFile: path.join(home, "accepted-app-list.json"),
      trustedKeys,
      platform: "linux",
      arch: "x64",
      fetch: site.fetch,
      mark: async (file) => {
        events.push(["mark", path.basename(file)]);
      },
      ...more,
    });
  const press = (delivery, id = "pages", options = {}) =>
    delivery.install(id, {
      confirm: async (version) => {
        events.push(["ask", version]);
        return true;
      },
      open: async (file) => {
        events.push([
          "open",
          path.basename(file),
          fs.readFileSync(file, "utf8"),
        ]);
        return "";
      },
      ...options,
    });
  const saved = () => (fs.existsSync(folder) ? fs.readdirSync(folder) : []);
  return {
    home,
    folder,
    events,
    start,
    press,
    saved,
    opened: () => events.filter(([what]) => what === "open").length,
  };
}

test("the Resource Delivery files are exact copies of the recorded commit", () => {
  const folder = path.join(root, "src/resource-delivery");
  assert.match(source.commit, /^[0-9a-f]{40}$/);
  assert.deepEqual(
    fs.readdirSync(folder).sort(),
    ["SOURCE.json", ...Object.keys(source.files)].sort(),
  );
  for (const [name, blob] of Object.entries(source.files)) {
    const data = Buffer.from(
      fs.readFileSync(path.join(folder, name), "utf8").replaceAll("\r\n", "\n"),
    );
    assert.equal(
      crypto
        .createHash("sha1")
        .update(`blob ${data.length}\0`)
        .update(data)
        .digest("hex"),
      blob,
      `${name} was changed here`,
    );
  }
});

test("it is switched off: no key is trusted, and nothing is fetched or saved", () => {
  assert.deepEqual(RELEASE_KEYS, {});
  const delivery = createProductDelivery({
    folder: "unused",
    stateFile: "unused",
    fetch: () => assert.fail("nothing may be fetched"),
  });
  assert.equal(delivery.isOn, false);
  assert.equal(fs.existsSync("unused"), false);
  // Keys come only from the Suite's own code, never from a setting or from outside.
  const main = fs.readFileSync(path.join(root, "src/main.js"), "utf8");
  assert.match(
    main,
    /createProductDelivery\(\{ folder: [^\n]+, stateFile: [^\n]+ \}\)/,
  );
});

// Runs the real code behind Install and Update, with everything around it replaced.
function pressInstall(productDelivery) {
  const main = fs.readFileSync(path.join(root, "src/main.js"), "utf8");
  const opening = "ipcMain.handle('products:get', ";
  const start = main.indexOf(opening) + opening.length;
  const browser = [];
  const handler = vm.runInNewContext(
    `(${main.slice(start, main.indexOf("\n});", start) + 2)})`,
    {
      productDelivery,
      requireSuiteProduct: () => "Brightdesk Pages",
      findInstalledProducts: async () => ({ pages: { installed: true, version: "0.1.0" } }),
      findProductRelease: async () => ({ available: true, version: "0.2.0", url: "https://github.com/page" }),
      mainWindow: {},
      dialog: { showMessageBox: async (_window, { message }) => ({ response: message === "Open the installer for Brightdesk Pages 0.2.0?" ? 1 : 0 }) },
      shell: { openExternal: async (url) => browser.push(url), openPath: async (file) => `opened ${file}` },
    },
  );
  return handler({}, "pages").then((result) => ({ result, browser }));
}

test("switched off, Install opens the release page in the browser as before", async () => {
  const { result, browser } = await pressInstall({
    isOn: false,
    install: () => assert.fail("it is switched off"),
  });
  assert.deepEqual(browser, ["https://github.com/page"]);
  assert.equal(result.reason, "opened");
});

test("switched on, Install asks the person and never opens the browser", async () => {
  let given;
  const { browser } = await pressInstall({
    isOn: true,
    install: async (id, options) => {
      given = { id, installedVersion: options.installedVersion, agreed: await options.confirm("0.2.0"), opened: await options.open("x.deb") };
    },
  });
  assert.deepEqual(browser, []);
  assert.deepEqual(given, { id: "pages", installedVersion: "0.1.0", agreed: true, opened: "opened x.deb" });
});

test("it can be on only where there is an installer for the computer", () => {
  const isOn = (platform, arch) =>
    createProductDelivery({
      folder: "",
      stateFile: "",
      trustedKeys,
      platform,
      arch,
    }).isOn;
  assert.deepEqual(
    [
      isOn("win32", "x64"),
      isOn("win32", "arm64"),
      isOn("darwin", "arm64"),
      isOn("linux", "x64"),
    ],
    [true, true, true, true],
  );
  assert.deepEqual(
    [isOn("linux", "arm64"), isOn("freebsd", "x64")],
    [false, false],
  );
});

test("all ten apps, and nothing else, have a name in the list", async () => {
  const { APP_TARGETS } = await resourceDelivery;
  assert.deepEqual(
    Object.keys(LIST_NAMES).sort(),
    Object.keys(PRODUCT_MANIFEST).sort(),
  );
  assert.deepEqual(
    [...Object.values(LIST_NAMES), "suite"].sort(),
    [...APP_TARGETS].sort(),
  );
});

test("Install fetches that one app, checks it, asks, and then opens its installer", async (t) => {
  const site = await github();
  const { events, start, press, saved } = computer(t, site);
  const seen = [];
  const result = await press(start(), "pages", {
    onProgress: (progress) => seen.push(progress),
  });
  assert.deepEqual(result, {
    opened: true,
    version: "0.1.0",
    message: MESSAGES.opened,
  });
  const name = "brightdesk-pages-0.1.0-amd64.deb";
  assert.deepEqual(events, [
    ["mark", name],
    ["ask", "0.1.0"],
    ["open", name, `installer ${name}`],
  ]);
  assert.deepEqual(saved(), [name]);
  assert.equal(
    site.asked.some((url) => url.includes("sheets")),
    false,
  );
  assert.equal(seen.at(-1).received, seen.at(-1).total);
});

test("the file for Windows and the one for macOS are the right ones", async (t) => {
  for (const [platform, format, name] of [
    ["win32", "nsis", "Brightdesk-To-Do-0.1.0-x64.exe"],
    ["darwin", "pkg", "Brightdesk-To-Do-0.1.0-universal.pkg"],
  ]) {
    const { events, start, press } = computer(
      t,
      await github({ apps: ["to-do"], format }),
      { platform },
    );
    assert.equal((await press(start(), "todo")).opened, true);
    assert.equal(events.at(-1)[1], name);
  }
});

test("saying no opens nothing, and the saved file is checked and used the next time", async (t) => {
  const site = await github();
  const { start, press, opened, saved, folder } = computer(t, site);
  const delivery = start();
  assert.deepEqual(
    await press(delivery, "pages", { confirm: async () => false }),
    { opened: false, version: "0.1.0", message: MESSAGES.later },
  );
  assert.equal(opened(), 0);
  assert.equal((await press(delivery)).opened, true);
  assert.equal(site.installersFetched(), 1);

  // Damaged on the disk since then: it is fetched again and never opened as it is.
  fs.writeFileSync(path.join(folder, saved()[0]), "damaged");
  assert.equal((await press(delivery)).opened, true);
  assert.equal(site.installersFetched(), 2);
});

test("without internet nothing happens, and it works again without a restart", async (t) => {
  const site = await github();
  const { start, press, opened, saved } = computer(t, site);
  const delivery = start();
  site.online = false;
  assert.deepEqual(await press(delivery), {
    opened: false,
    message: MESSAGES.offline,
  });
  assert.equal(site.asked.length, 1, "it does not keep trying");
  assert.deepEqual([opened(), saved()], [0, []]);
  site.online = true;
  assert.equal((await press(delivery)).opened, true);
});

test("a connection that drops or goes quiet halfway leaves nothing behind", async (t) => {
  t.mock.method(console, "error", () => {});
  const site = await github();
  const { start, press, opened, saved } = computer(t, site, {
    quietLimitMs: 150,
  });
  const delivery = start();
  const half =
    (end) =>
    (name, { signal }) =>
      name.endsWith(".deb") &&
      new Response(
        new ReadableStream({
          start(controller) {
            controller.enqueue(Buffer.from("inst"));
            signal.addEventListener("abort", () =>
              controller.error(signal.reason),
            );
            end(controller);
          },
        }),
      );
  for (const end of [
    (controller) =>
      setTimeout(() => controller.error(new Error("connection reset")), 20),
    () => {},
  ]) {
    site.answer = half(end);
    assert.deepEqual(await press(delivery), {
      opened: false,
      message: MESSAGES.stopped,
    });
    assert.deepEqual([opened(), saved()], [0, []]);
  }
  site.answer = null;
  assert.equal((await press(delivery)).opened, true);
});

test("cancelling stops at once, says nothing and leaves nothing behind", async (t) => {
  const site = await github();
  const { start, press, opened, saved } = computer(t, site);
  const delivery = start();
  const cancel = new AbortController();
  assert.deepEqual(
    await press(delivery, "pages", {
      signal: cancel.signal,
      onProgress: () => cancel.abort(),
    }),
    { opened: false, message: "" },
  );
  assert.deepEqual([opened(), saved()], [0, []]);
  assert.deepEqual(
    await press(delivery, "pages", { signal: AbortSignal.abort() }),
    { opened: false, message: "" },
  );
  assert.equal((await press(delivery)).opened, true);
});

test("a changed installer or a changed list is never opened", async (t) => {
  t.mock.method(console, "error", () => {});
  const site = await github();
  const { start, press, opened, saved } = computer(t, site);
  const delivery = start();
  const name = "brightdesk-pages-0.1.0-amd64.deb";
  const good = site.files.get(name);
  site.files.set(name, Buffer.from("X".repeat(good.length)));
  assert.deepEqual(await press(delivery), {
    opened: false,
    message: MESSAGES.stopped,
  });
  site.files.set(name, good);

  const list = site.files.get("brightdesk-list.json");
  site.files.set(
    "brightdesk-list.json",
    Buffer.from(list.toString().replaceAll("0.1.0", "0.1.1")),
  );
  const before = site.installersFetched();
  assert.deepEqual(await press(delivery), {
    opened: false,
    message: MESSAGES.refused,
  });
  assert.deepEqual(
    [opened(), saved(), site.installersFetched()],
    [0, [], before],
  );
});

test("an older list is refused, also after the Suite was closed", async (t) => {
  const site = await github({ version: "0.2.0", sequence: 2 });
  const { start, press, home } = computer(t, site);
  assert.equal((await press(start())).opened, true);
  site.fetch = undefined;
  const older = await github({ version: "0.1.0", sequence: 1 });
  const later = createProductDelivery({
    folder: path.join(home, "installers"),
    stateFile: path.join(home, "accepted-app-list.json"),
    trustedKeys,
    platform: "linux",
    arch: "x64",
    fetch: older.fetch,
  });
  assert.deepEqual(await press(later), {
    opened: false,
    message: MESSAGES.refused,
  });
});

test("it offers an app only when there is something newer", async (t) => {
  const site = await github({ version: "0.10.0" });
  const { start, press } = computer(t, site);
  const delivery = start();
  assert.deepEqual(
    await press(delivery, "pages", { installedVersion: "0.10.0" }),
    { opened: false, reason: "latest", version: "0.10.0" },
  );
  assert.deepEqual(
    await press(delivery, "pages", { installedVersion: "0.11.0" }),
    { opened: false, reason: "latest", version: "0.11.0" },
  );
  assert.deepEqual(await press(delivery, "notes"), {
    opened: false,
    reason: "unreleased",
  });
  assert.equal(site.installersFetched(), 0);
  assert.equal(
    (await press(delivery, "pages", { installedVersion: "0.9.0" })).opened,
    true,
  );
  await assert.rejects(press(delivery, "outlook"), /Unsupported/);
});

test("one download at a time, and only the newest installer is kept", async (t) => {
  const site = await github();
  const { start, press, saved } = computer(t, site);
  const delivery = start();
  let second;
  await press(delivery, "pages", {
    confirm: async () => {
      second = await press(delivery, "sheets");
      return false;
    },
  });
  assert.deepEqual(second, { opened: false, message: MESSAGES.busy });
  assert.equal((await press(delivery, "sheets")).opened, true);
  assert.deepEqual(saved(), ["brightdesk-sheets-0.1.0-amd64.deb"]);
});

test("an installer that does not open is reported", async (t) => {
  const { start, press } = computer(t, await github());
  const delivery = start();
  await assert.rejects(
    press(delivery, "pages", {
      open: async () => "No program can open this file.",
    }),
    /No program can open/,
  );
  assert.equal((await press(delivery)).opened, true);
});

test("the bell can use the same list, with one request for all the apps", async (t) => {
  const site = await github({ version: "0.2.0" });
  const { start } = computer(t, site);
  const delivery = start();
  assert.deepEqual(await delivery.findVersions(), {
    pages: "0.2.0",
    sheets: "0.2.0",
  });
  const mac = {
    platform: "darwin",
    env: {},
    homeDir: "/Users/sam",
    run: async () => "0.1.0\n",
    exists: (file) =>
      ["Pages", "Notes"].some(
        (name) => file === `/Applications/Brightdesk ${name}.app`,
      ),
    fetch: async (url) => (
      assert.match(url, /Brightdesk-suite/),
      { status: 404, ok: false }
    ),
  };
  site.asked.length = 0;
  assert.deepEqual(
    await findUpdates("0.1.0", {
      ...mac,
      findProductVersions: delivery.findVersions,
    }),
    { suite: null, products: { pages: "0.2.0" }, failed: 0 },
  );
  assert.equal(site.asked.filter((url) => url.includes("/latest/")).length, 1);
  site.online = false;
  assert.deepEqual(
    await findUpdates("0.1.0", {
      ...mac,
      findProductVersions: delivery.findVersions,
    }),
    { suite: null, products: {}, failed: 2 },
  );
});

test("Windows and macOS are told that the file came from the internet", async (t) => {
  const calls = [];
  await markAsDownloaded("/x/a.pkg", {
    platform: "darwin",
    now: 1_800_000_000_000,
    run: async (...call) => calls.push(call),
  });
  assert.deepEqual(calls, [
    [
      "/usr/bin/xattr",
      [
        "-w",
        "com.apple.quarantine",
        "0081;6b49d200;Brightdesk Office Suite;",
        "/x/a.pkg",
      ],
    ],
  ]);

  const { home } = computer(t, {});
  const file = path.join(home, "installer");
  fs.writeFileSync(file, "installer");
  await markAsDownloaded(file);
  if (process.platform === "darwin")
    assert.match(
      execFileSync("/usr/bin/xattr", ["-p", "com.apple.quarantine", file], {
        encoding: "utf8",
      }),
      /^0081;[0-9a-f]+;Brightdesk Office Suite;/,
    );
  if (process.platform === "win32")
    assert.match(
      fs.readFileSync(`${file}:Zone.Identifier`, "utf8"),
      /ZoneId=3/,
    );
  assert.equal(fs.readFileSync(file, "utf8"), "installer");
});
