"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { findInstalledProducts, findProductRelease, findRunningProducts, findUpdates, uninstallProduct } = require('../src/product-manager');

const WINDOWS_LISTING = [
  "HKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\1111",
  "    DisplayName    REG_SZ    Brightdesk Pages 0.1.0",
  '    UninstallString    REG_SZ    "C:\\Users\\Sam Lee\\AppData\\Local\\Programs\\brightdesk-pages\\Uninstall Brightdesk Pages.exe" /currentuser',
  "    DisplayVersion    REG_SZ    0.1.0",
  "",
  "HKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\2222",
  "    DisplayName    REG_SZ    Brightdesk Notes 0.1.0",
  '    UninstallString    REG_SZ    "C:\\Other\\something-else.exe" /S',
  "    DisplayVersion    REG_SZ    0.1.0",
  "",
  "HKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\3333",
  "    DisplayName    REG_SZ    Brightdesk Office Suite 0.1.0",
  "    DisplayVersion    REG_SZ    0.1.0",
].join("\r\n");

function windows(calls = []) {
  return {
    platform: "win32",
    env: {},
    homeDir: "C:\\Users\\Sam Lee",
    exists: () => false,
    run: async (command, args) => {
      calls.push([command, ...args]);
      return command === "reg.exe" && args[1].startsWith("HKCU")
        ? WINDOWS_LISTING
        : "";
    },
  };
}

test("Windows reports only programs that Windows itself lists as installed", async () => {
  const products = await findInstalledProducts(windows());
  assert.equal(products.pages.version, "0.1.0");
  assert.deepEqual(
    Object.keys(products).filter((id) => products[id].installed),
    ["pages", "notes"],
  );
});

test("Windows removal starts that program's own uninstaller and nothing else", async () => {
  const calls = [];
  await uninstallProduct("pages", windows(calls));
  assert.deepEqual(calls.at(-1), [
    "C:\\Users\\Sam Lee\\AppData\\Local\\Programs\\brightdesk-pages\\Uninstall Brightdesk Pages.exe",
    "/currentuser",
  ]);
  const before = calls.length;
  await assert.rejects(
    uninstallProduct("notes", windows(calls)),
    /cannot remove this copy/,
  );
  assert.ok(calls.slice(before).every(([command]) => command === "reg.exe"));
  await assert.rejects(
    uninstallProduct("sheets", windows(calls)),
    /is not installed/,
  );
});

test("macOS removal moves the installed program to the Trash", async () => {
  const trashed = [];
  const options = {
    platform: "darwin",
    env: {},
    homeDir: "/Users/sam",
    exists: (file) => file === "/Applications/Brightdesk To Do.app",
    run: async () => "0.1.0\n",
    trashItem: async (file) => {
      trashed.push(file);
    },
  };
  const products = await findInstalledProducts(options);
  assert.equal(products.todo.version, "0.1.0");
  assert.equal(products.pages.installed, false);
  await uninstallProduct("todo", options);
  assert.deepEqual(trashed, ["/Applications/Brightdesk To Do.app"]);
});

test("Linux removal asks for permission and removes only the package that owns the program", async () => {
  const calls = [];
  const linux = (owner) => ({
    platform: "linux",
    env: {},
    homeDir: "/home/sam",
    exists: (file) =>
      file === "/usr/share/applications/org.brightdesk.notes.desktop",
    run: async (command, args) => {
      calls.push([command, ...args]);
      if (args[0] === "-S") return `${owner}: ${args[1]}\n`;
      return "0.1.0";
    },
  });
  assert.equal(
    (await findInstalledProducts(linux("brightdesk-notes"))).notes.version,
    "0.1.0",
  );
  await uninstallProduct("notes", linux("brightdesk-notes"));
  assert.deepEqual(calls.at(-1), [
    "pkexec",
    "apt-get",
    "remove",
    "-y",
    "brightdesk-notes",
  ]);
  const before = calls.length;
  await assert.rejects(
    uninstallProduct("notes", linux("coreutils")),
    /cannot remove this copy/,
  );
  assert.ok(calls.slice(before).every(([command]) => command === "dpkg-query"));
});

test("Install and Update open only the official release, and say so when there is none", async () => {
  const asked = [];
  const reply = (status, body) => async (url) => {
    asked.push(url);
    return { status, ok: status === 200, json: async () => body };
  };
  const missing = await findProductRelease("slides", { fetch: reply(404) });
  assert.equal(missing.available, false);
  assert.match(missing.message, /has not been released yet/);
  const release = await findProductRelease("slides", {
    fetch: reply(200, {
      tag_name: "v0.2.0",
      html_url: "https://example.com/fake",
    }),
  });
  assert.deepEqual(release, {
    available: true,
    version: "0.2.0",
    url: "https://github.com/conz20/Brightdesk-Decks/releases/tag/v0.2.0",
  });
  assert.deepEqual(
    [...new Set(asked)],
    ["https://api.github.com/repos/conz20/Brightdesk-Decks/releases/latest"],
  );
  await assert.rejects(
    findProductRelease("slides", {
      fetch: reply(200, { tag_name: "../../evil" }),
    }),
    /no usable version/,
  );
  await assert.rejects(
    findProductRelease("outlook", { fetch: reply(200, {}) }),
    /Unsupported/,
  );
});

test('programs in use are recognised by their own program file on each system', async () => {
  assert.deepEqual(await findRunningProducts({ platform: 'win32', run: async () => '"Brightdesk Pages.exe","42","Console","1","90 K"\r\n"Brightdesk Office Suite.exe","7","Console","1","9 K"\r\n' }), ['pages']);
  assert.deepEqual(await findRunningProducts({ platform: 'darwin', run: async () => '/Applications/Brightdesk To Do.app/Contents/MacOS/Brightdesk To Do\n/usr/bin/login\n' }), ['todo']);
  assert.deepEqual(await findRunningProducts({ platform: 'linux', linuxPrograms: () => ['/opt/Brightdesk Decks/brightdesk-decks', '/usr/bin/bash'] }), ['slides']);
});

test('finds a newer Suite and newer installed apps, and counts failed checks', async () => {
  const look = (suiteRelease, offline = []) => findUpdates('0.9.0', {
    platform: 'darwin', env: {}, homeDir: '/Users/sam', run: async () => '0.9.0\n',
    exists: file => ['Pages', 'Sheets', 'Decks'].some(name => file === `/Applications/Brightdesk ${name}.app`),
    fetch: async url => {
      if (offline.some(name => url.includes(name))) throw new Error('offline');
      if (url.includes('Brightdesk-suite') && !suiteRelease) return { status: 404, ok: false };
      const version = url.includes('Brightdesk-suite') ? suiteRelease : url.includes('Brightdesk-Pages') ? 'v0.10.0' : url.includes('Brightdesk-Sheets') ? 'v0.9.0' : 'v0.8.9';
      return { status: 200, ok: true, json: async () => ({ tag_name: version }) };
    }
  });
  assert.deepEqual(await look('v1.0.0'), { suite: '1.0.0', products: { pages: '0.10.0' }, failed: 0 });
  assert.deepEqual(await look(null), { suite: null, products: { pages: '0.10.0' }, failed: 0 });
  assert.deepEqual(await look('v0.9.0', ['Brightdesk-Pages']), { suite: null, products: {}, failed: 1 });
  assert.deepEqual(await look('v1.0.0', ['Brightdesk-suite']), { suite: null, products: { pages: '0.10.0' }, failed: 1 });
});
