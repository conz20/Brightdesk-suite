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
const problem = (reason) => ({
  opened: false,
  reason,
  message: MESSAGES[reason],
});
const sha256 = (data) => crypto.createHash("sha256").update(data).digest("hex");

/** A GitHub with one release of the list, and the installers that the list names. */
async function github({
  version = "0.1.0",
  sequence = 1,
  apps = ["pages", "sheets"],
  format = "deb",
  contents = (name) => `installer ${name}`,
  keyId = "practice-main",
  signer = privateKey,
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
      keyId,
      sequence,
      resources,
      issuedAt: new Date(Date.now() - 1000).toISOString(),
      expiresAt: new Date(Date.now() + 30 * DAY).toISOString(),
    }),
  );
  files.set("brightdesk-list.json", list);
  files.set(
    "brightdesk-list.json.sig",
    Buffer.from(crypto.sign(null, list, signer).toString("base64")),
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
  const openFile = async (file) => {
    events.push(["open", path.basename(file), fs.readFileSync(file, "utf8")]);
    return "";
  };
  // Install, and Open installer when the installer is ready.
  const press = async (delivery, id = "pages", options = {}) => {
    const result = await delivery.install(id, options);
    return result.ready ? delivery.openInstaller(id, openFile) : result;
  };
  const saved = () => (fs.existsSync(folder) ? fs.readdirSync(folder) : []);
  return {
    home,
    folder,
    events,
    start,
    press,
    openFile,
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

// Runs the real code behind the buttons of a card, with everything around it replaced.
function pressButton(channel, productDelivery, event = {}) {
  const main = fs.readFileSync(path.join(root, "src/main.js"), "utf8");
  const opening = `ipcMain.handle('${channel}', `;
  const start = main.indexOf(opening) + opening.length;
  const browser = [];
  const handler = vm.runInNewContext(
    `(${main.slice(start, main.indexOf("\n});", start) + 2)})`,
    {
      productDelivery,
      requireSuiteProduct: (sender) => {
        if (sender.stranger) throw new Error("Invalid sender.");
      },
      findInstalledProducts: async () => ({ pages: { installed: true, version: "0.1.0" } }),
      findProductRelease: async () => ({ available: true, version: "0.2.0", url: "https://github.com/page" }),
      shell: { openExternal: async (url) => browser.push(url), openPath: async (file) => `opened ${file}` },
    },
  );
  return Promise.resolve(handler(event, "pages")).then((result) => ({
    result,
    browser,
  }));
}

test("switched off, Install opens the release page in the browser as before", async () => {
  const { result, browser } = await pressButton("products:get", {
    isOn: false,
    install: () => assert.fail("it is switched off"),
  });
  assert.deepEqual(browser, ["https://github.com/page"]);
  assert.equal(result.reason, "opened");
});

test("switched on, Install reports its progress and opens neither the browser nor the installer", async () => {
  const sent = [];
  const sender = {
    closed: false,
    isDestroyed: () => sender.closed,
    send: (...message) => sent.push(message),
  };
  const { browser, result } = await pressButton(
    "products:get",
    {
      isOn: true,
      install: async (
        id,
        { installedVersion, onProgress, onWaiting, ...more },
      ) => {
        assert.deepEqual([id, installedVersion, more], ["pages", "0.1.0", {}]);
        onWaiting();
        const [channel, { id: app, waiting }] = sent.pop();
        assert.deepEqual(
          [channel, app, waiting],
          ["products:progress", "pages", true],
        );
        for (const received of [0, 1, 500, 501, 1000])
          onProgress({ received, total: 1000 });
        sender.closed = true;
        onProgress({ received: 250, total: 1000 });
        return "ready";
      },
    },
    { sender },
  );
  assert.deepEqual([browser, result], [[], "ready"]);
  assert.deepEqual(
    sent.map(([channel, { id, percent, received }]) => [
      channel,
      id,
      percent,
      received,
    ]),
    [
      ["products:progress", "pages", 0, 0],
      ["products:progress", "pages", 50, 500],
      ["products:progress", "pages", 100, 1000],
    ],
  );
});

test("Cancel and Open installer reach the download, and only from the Suite's own window", async () => {
  const asked = [];
  const delivery = {
    cancel: (id) => asked.push(`cancel ${id}`),
    openInstaller: async (id, open) => asked.push([id, await open("x.deb")]),
  };
  await pressButton("products:cancel", delivery);
  await pressButton("products:open-installer", delivery);
  assert.deepEqual(asked, ["cancel pages", ["pages", "opened x.deb"]]);
  for (const channel of ["products:cancel", "products:open-installer"])
    assert.throws(
      () => pressButton(channel, delivery, { stranger: true }),
      /Invalid sender/,
    );
  assert.equal(asked.length, 2);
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

test("Install fetches that one app and checks it, and only Open installer opens it", async (t) => {
  const site = await github();
  const { events, start, openFile, saved } = computer(t, site);
  const seen = [];
  const delivery = start();
  const name = "brightdesk-pages-0.1.0-amd64.deb";
  assert.deepEqual(
    await delivery.install("pages", {
      onProgress: (progress) => seen.push(progress),
    }),
    { ready: true, version: "0.1.0", message: "" },
  );
  assert.deepEqual(events, [["mark", name]]);
  assert.deepEqual(await delivery.openInstaller("pages", openFile), {
    opened: true,
    reason: "installerOpen",
    version: "0.1.0",
    message: MESSAGES.installerOpen,
  });
  assert.deepEqual(events, [
    ["mark", name],
    ["open", name, `installer ${name}`],
  ]);
  assert.equal(seen[0].received, 0);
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

test("an installer that waited is checked again, and is used the next time", async (t) => {
  t.mock.method(console, "error", () => {});
  const site = await github();
  const { start, press, openFile, opened, saved, folder } = computer(t, site);
  const delivery = start();
  await delivery.install("pages");
  assert.equal(opened(), 0);
  assert.equal((await press(start())).opened, true);
  assert.equal(site.installersFetched(), 1);

  // Changed or removed while it waited: it is not opened, and Open installer fetches nothing.
  const file = path.join(folder, saved()[0]);
  for (const spoil of [
    () => fs.writeFileSync(file, "damaged"),
    () => fs.rmSync(file),
  ]) {
    await delivery.install("pages");
    spoil();
    const before = site.asked.length;
    assert.deepEqual(
      await delivery.openInstaller("pages", openFile),
      problem("stopped"),
    );
    assert.deepEqual([opened(), site.asked.length], [1, before]);
  }
  // Without a checked installer there is nothing to open.
  for (const id of ["pages", "sheets"])
    assert.deepEqual(
      await delivery.openInstaller(id, openFile),
      problem("stopped"),
    );
  assert.equal(opened(), 1);
  await press(delivery);
  const fetched = site.installersFetched();

  // Damaged on the disk since then: it is fetched again and never opened as it is.
  fs.writeFileSync(path.join(folder, saved()[0]), "damaged");
  assert.equal((await press(delivery)).opened, true);
  assert.equal(site.installersFetched(), fetched + 1);
});

test("without internet nothing happens, and it works again without a restart", async (t) => {
  const site = await github();
  const { start, press, opened, saved } = computer(t, site);
  const delivery = start();
  site.online = false;
  assert.deepEqual(await press(delivery), problem("offline"));
  assert.equal(site.asked.length, 1, "it does not keep trying");
  assert.deepEqual([opened(), saved()], [0, []]);
  site.online = true;
  assert.equal((await press(delivery)).opened, true);
});

test("a connection that drops or goes quiet halfway leaves only the first part, and never an installer", async (t) => {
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
    assert.deepEqual(await press(delivery), problem("stopped"));
    assert.equal(opened(), 0);
    assert.equal(saved().length, 1);
    assert.match(saved()[0], /^\.[0-9a-f]{64}\.partial$/);
  }
  // This server always sends the whole file, so it starts again.
  site.answer = null;
  assert.equal((await press(delivery)).opened, true);
  assert.deepEqual(saved(), ["brightdesk-pages-0.1.0-amd64.deb"]);
});

test("cancelling stops at once, says nothing and leaves nothing behind", async (t) => {
  const site = await github();
  const { start, press, opened, saved } = computer(t, site);
  const delivery = start();
  const cancelled = { cancelled: true, message: "" };
  delivery.cancel("pages");
  // While it downloads, and while the list is still being read.
  assert.deepEqual(
    await press(delivery, "pages", {
      onProgress: ({ received }) => received && delivery.cancel("pages"),
    }),
    cancelled,
  );
  assert.deepEqual([opened(), saved()], [0, []]);
  const early = press(delivery);
  delivery.cancel("pages");
  assert.deepEqual(await early, cancelled);
  assert.deepEqual([opened(), saved()], [0, []]);
  assert.equal((await press(delivery)).opened, true);
});

/** Loses the connection of an app after the first bytes, and then sends only what is asked for. */
function loseConnection(site, app) {
  const ranges = [];
  site.lost = true;
  site.answer = (name, { headers } = {}) => {
    if (!name.endsWith(".deb") || !name.includes(app)) return null;
    ranges.push(headers.Range);
    const all = site.files.get(name);
    if (!site.lost) {
      const from = Number(headers.Range?.match(/\d+/)[0] || 0);
      return new Response(all.subarray(from), {
        status: from ? 206 : 200,
        headers: from
          ? { "content-range": `bytes ${from}-${all.length - 1}/${all.length}` }
          : {},
      });
    }
    let sent = false;
    return new Response(
      new ReadableStream({
        pull(controller) {
          if (sent) return controller.error(new Error("connection lost"));
          sent = true;
          controller.enqueue(all.subarray(0, 4));
        },
      }),
    );
  };
  return ranges;
}

test("after a lost connection, Try again goes on where the download stopped", async (t) => {
  const site = await github();
  let free = 1e9;
  const { start, press, openFile, opened, saved } = computer(t, site, {
    freeSpace: async () => free,
  });
  const delivery = start();
  const ranges = loseConnection(site, "pages");
  assert.deepEqual(await press(delivery), problem("stopped"));
  assert.equal(saved().length, 1);
  assert.match(saved()[0], /^\.[0-9a-f]{64}\.partial$/);

  // Another app in between does not throw the first part away.
  assert.equal((await delivery.install("sheets")).ready, true);
  site.lost = false;
  // Only the rest has to fit on the disk.
  free = site.files.get("brightdesk-pages-0.1.0-amd64.deb").length - 4;
  assert.equal((await delivery.install("pages")).ready, true);
  assert.deepEqual(ranges, [undefined, "bytes=4-"]);
  assert.equal((await delivery.openInstaller("pages", openFile)).opened, true);
  assert.equal(opened(), 1);
  assert.deepEqual(saved().sort(), [
    "brightdesk-pages-0.1.0-amd64.deb",
    "brightdesk-sheets-0.1.0-amd64.deb",
  ]);
});

test("one byte too little space for the rest is found as well", async (t) => {
  const site = await github();
  let free = 1e9;
  const { start, press } = computer(t, site, { freeSpace: async () => free });
  const delivery = start();
  const ranges = loseConnection(site, "pages");
  assert.deepEqual(await press(delivery), problem("stopped"));
  site.lost = false;
  free = site.files.get("brightdesk-pages-0.1.0-amd64.deb").length - 5;
  assert.deepEqual(await press(delivery), problem("noSpace"));
  free += 1;
  assert.equal((await press(delivery)).opened, true);
  assert.equal(ranges.at(-1), "bytes=4-");
});

test("the first part is still used after the Suite was closed", async (t) => {
  const site = await github();
  const { start, press } = computer(t, site);
  const ranges = loseConnection(site, "pages");
  assert.deepEqual(await press(start()), problem("stopped"));
  site.lost = false;
  assert.equal((await press(start())).opened, true);
  assert.equal(ranges.at(-1), "bytes=4-");
});

test("Cancel after a lost connection leaves nothing behind", async (t) => {
  const site = await github();
  const { start, press, saved } = computer(t, site);
  const delivery = start();
  loseConnection(site, "pages");
  assert.deepEqual(await press(delivery), problem("stopped"));
  const again = await press(delivery, "pages", {
    onProgress: ({ received }) => received && delivery.cancel("pages"),
  });
  assert.deepEqual(again, { cancelled: true, message: "" });
  assert.deepEqual(saved(), []);
});

test("a list from the spare key is accepted as well, and a key that is taken out is refused", async (t) => {
  const spare = crypto.generateKeyPairSync("ed25519");
  const sealedWithSpare = await github({ signer: spare.privateKey, keyId: "practice-spare" });
  const both = {
    ...trustedKeys,
    "practice-spare": spare.publicKey.export({ type: "spki", format: "pem" }),
  };
  const accepts = computer(t, sealedWithSpare, { trustedKeys: both });
  assert.equal((await accepts.press(accepts.start())).opened, true);

  const withMain = computer(t, await github(), { trustedKeys: both });
  assert.equal((await withMain.press(withMain.start())).opened, true);

  const takenOut = computer(t, sealedWithSpare);
  assert.deepEqual(await takenOut.press(takenOut.start()), problem("refused"));
  assert.equal(takenOut.opened(), 0);
});

test("a changed installer or a changed list is never opened", async (t) => {
  t.mock.method(console, "error", () => {});
  const site = await github();
  const { start, press, opened, saved } = computer(t, site);
  const delivery = start();
  const name = "brightdesk-pages-0.1.0-amd64.deb";
  const good = site.files.get(name);
  site.files.set(name, Buffer.from("X".repeat(good.length)));
  assert.deepEqual(await press(delivery), problem("stopped"));
  site.files.set(name, good);

  const list = site.files.get("brightdesk-list.json");
  site.files.set(
    "brightdesk-list.json",
    Buffer.from(list.toString().replaceAll("0.1.0", "0.1.1")),
  );
  const before = site.installersFetched();
  assert.deepEqual(await press(delivery), problem("refused"));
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
  assert.deepEqual(await press(later), problem("refused"));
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

/** Holds every installer back until the test lets it go. */
function holdInstallers(site) {
  const held = new Map();
  site.answer = (name, { signal } = {}) => {
    if (!name.endsWith(".deb")) return null;
    return new Promise((resolve, reject) => {
      held.set(name.split("-")[1], () =>
        resolve(new Response(site.files.get(name))),
      );
      signal?.addEventListener("abort", () => reject(signal.reason));
    });
  };
  const fetching = async (app) => {
    for (let i = 0; i < 200 && !held.has(app); i += 1)
      await new Promise((resolve) => setTimeout(resolve, 5));
    assert.ok(held.has(app), `${app} is being fetched`);
  };
  return {
    held,
    fetching,
    letGo: async (app) => {
      await fetching(app);
      held.get(app)();
    },
  };
}

test("apps asked for together are fetched one at a time, in that order", async (t) => {
  const site = await github({ apps: ["pages", "sheets", "notes"] });
  const { start, openFile, opened, saved } = computer(t, site);
  const { held, fetching, letGo } = holdInstallers(site);
  const delivery = start();
  const waiting = [];
  const ask = (id) =>
    delivery.install(id, { onWaiting: () => waiting.push(id) });
  const all = ["pages", "sheets", "notes"].map(ask);
  await fetching("pages");
  assert.deepEqual(waiting, ["sheets", "notes"]);
  assert.deepEqual([...held.keys()], ["pages"], "only one is fetched");
  assert.deepEqual(await ask("pages"), problem("busy"), "asked for twice");
  assert.deepEqual(await ask("notes"), problem("busy"), "already waiting");

  await letGo("pages");
  assert.equal((await all[0]).ready, true);
  await fetching("sheets");
  assert.deepEqual([...held.keys()], ["pages", "sheets"]);
  // A finished installer can be opened while the next one is on its way.
  assert.equal((await delivery.openInstaller("pages", openFile)).opened, true);
  await letGo("sheets");
  await letGo("notes");
  assert.deepEqual(
    (await Promise.all(all)).map((result) => result.ready),
    [true, true, true],
  );
  // An installer that was opened may still be running, so its file has to stay.
  assert.deepEqual(saved().sort(), [
    "brightdesk-notes-0.1.0-amd64.deb",
    "brightdesk-pages-0.1.0-amd64.deb",
    "brightdesk-sheets-0.1.0-amd64.deb",
  ]);
  for (const id of ["notes", "sheets"])
    assert.equal((await delivery.openInstaller(id, openFile)).opened, true);
  assert.equal(opened(), 3);
});

test("Cancel stops only its own app, also while that app is waiting", async (t) => {
  const site = await github({ apps: ["pages", "sheets", "notes"] });
  const { start, saved } = computer(t, site);
  const { held, fetching, letGo } = holdInstallers(site);
  const delivery = start();
  const [pages, sheets, notes] = ["pages", "sheets", "notes"].map((id) =>
    delivery.install(id),
  );
  await fetching("pages");
  delivery.cancel("sheets");
  assert.deepEqual(await sheets, { cancelled: true, message: "" });
  await new Promise((resolve) => setTimeout(resolve, 30));
  assert.deepEqual([...held.keys()], ["pages"], "nobody jumps the queue");
  delivery.cancel("database");
  delivery.cancel("pages");
  assert.deepEqual(await pages, { cancelled: true, message: "" });
  await letGo("notes");
  assert.equal((await notes).ready, true);
  assert.equal(held.has("sheets"), false, "a cancelled app is never fetched");
  assert.deepEqual(saved(), ["brightdesk-notes-0.1.0-amd64.deb"]);
});

test("an app that fails does not hold up the next one", async (t) => {
  const site = await github();
  const { start } = computer(t, site);
  site.answer = (name) =>
    name.includes("pages") ? new Response("damaged", { status: 200 }) : null;
  const delivery = start();
  const both = [delivery.install("pages"), delivery.install("sheets")];
  assert.deepEqual(await both[0], problem("stopped"));
  assert.equal((await both[1]).ready, true);
});

test("installers of an earlier start that nobody wants any more are removed", async (t) => {
  const site = await github();
  const { start, press, saved } = computer(t, site);
  await press(start(), "pages");
  assert.deepEqual(saved(), ["brightdesk-pages-0.1.0-amd64.deb"]);
  await press(start(), "sheets");
  assert.deepEqual(saved(), ["brightdesk-sheets-0.1.0-amd64.deb"]);
});

test("a full disk is found before the download, and it works again once there is space", async (t) => {
  const site = await github();
  let free = 5;
  const { start, press, saved } = computer(t, site, {
    freeSpace: async () => free,
  });
  const delivery = start();
  assert.deepEqual(await press(delivery), problem("noSpace"));
  assert.equal(site.installersFetched(), 0, "nothing is fetched for nothing");
  assert.deepEqual(saved(), []);
  free = 1e9;
  assert.equal((await delivery.install("pages")).ready, true);
  free = 0;
  // The checked copy is on the disk already, so it needs no more space.
  assert.equal((await press(delivery)).opened, true);
  // A computer that does not say how much is free is not refused.
  free = null;
  assert.equal((await press(delivery, "sheets")).opened, true);
});

test("a disk that fills up halfway is explained in the same way", async (t) => {
  const site = await github();
  site.answer = (name) =>
    name.endsWith(".deb")
      ? new Response(
          new ReadableStream({
            pull: (controller) =>
              controller.error(
                Object.assign(new Error("no space left on device"), {
                  code: "ENOSPC",
                }),
              ),
          }),
        )
      : null;
  const { start, press, saved } = computer(t, site);
  assert.deepEqual(await press(start()), problem("noSpace"));
  assert.deepEqual(saved(), []);
});

test("the free space of a real folder is read from the computer", async (t) => {
  const site = await github();
  const { start, press } = computer(t, site);
  const asked = t.mock.method(require("node:fs/promises"), "statfs");
  assert.equal((await press(start())).opened, true);
  assert.equal(asked.mock.callCount(), 1);
});

test("Open installer is only for an app whose installer was checked", async (t) => {
  const site = await github();
  const { start, openFile, opened } = computer(t, site);
  const delivery = start();
  await delivery.install("pages");
  assert.deepEqual(
    await delivery.openInstaller("sheets", openFile),
    problem("stopped"),
  );
  site.online = false;
  assert.deepEqual(await delivery.install("sheets"), problem("offline"));
  assert.deepEqual(
    await delivery.openInstaller("sheets", openFile),
    problem("stopped"),
  );
  assert.equal(opened(), 0);
  assert.equal((await delivery.openInstaller("pages", openFile)).opened, true);
  assert.deepEqual(
    await delivery.openInstaller("pages", openFile),
    problem("stopped"),
    "an opened installer is not offered twice",
  );
});

test("an installer that does not open is reported", async (t) => {
  const { start, press } = computer(t, await github());
  const delivery = start();
  await delivery.install("pages");
  await assert.rejects(
    delivery.openInstaller(
      "pages",
      async () => "No program can open this file.",
    ),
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
