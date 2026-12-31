"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");

const { findInstaller, menuProgram } = require("../scripts/verify-installer");
const {
  UPDATE_HOST,
  unexpectedRequests,
  until,
  standInInternet,
} = require("../scripts/verify-installed-suite");

const root = path.resolve(__dirname, "..");
const workflow = (name) =>
  fs.readFileSync(path.join(root, ".github", "workflows", name), "utf8");

test("the macOS package always installs into Applications", () => {
  const { pkg } = require("../package.json").build;
  assert.equal(pkg.installLocation, "/Applications");
  assert.equal(pkg.isRelocatable, false);
  const before = process.env.BRIGHTDESK_APP_ID;
  process.env.BRIGHTDESK_APP_ID = "pages";
  try {
    assert.equal(
      require("../electron-builder.app.config.js").pkg.isRelocatable,
      false,
    );
  } finally {
    if (before === undefined) delete process.env.BRIGHTDESK_APP_ID;
    else process.env.BRIGHTDESK_APP_ID = before;
  }
});

test("exactly one finished installer of each kind is tried", () => {
  const folder = fs.mkdtempSync(
    path.join(os.tmpdir(), "brightdesk-find-installer-"),
  );
  try {
    assert.throws(() => findInstaller(folder, ".exe"), /found 0/);
    fs.writeFileSync(path.join(folder, "Suite.exe"), "");
    fs.writeFileSync(path.join(folder, "Suite.exe.blockmap"), "");
    assert.equal(findInstaller(folder, ".exe"), path.join(folder, "Suite.exe"));
    fs.writeFileSync(path.join(folder, "Older.exe"), "");
    assert.throws(() => findInstaller(folder, ".exe"), /found 2/);
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
});

test("the program is found in a Linux menu entry with and without quote marks", () => {
  assert.equal(
    menuProgram(
      '[Desktop Entry]\nExec="/opt/Brightdesk Office Suite/suite" %U\n',
    ),
    "/opt/Brightdesk Office Suite/suite",
  );
  assert.equal(
    menuProgram("[Desktop Entry]\nExec=/opt/Suite/suite %U\n"),
    "/opt/Suite/suite",
  );
  assert.throws(
    () => menuProgram("[Desktop Entry]\nName=Suite\n"),
    /does not start a program/,
  );
});

test("only the update check may ask for anything online", () => {
  assert.deepEqual(unexpectedRequests([UPDATE_HOST, UPDATE_HOST]), []);
  assert.deepEqual(
    unexpectedRequests([UPDATE_HOST, "example.com:443", "example.com:443"]),
    ["example.com:443"],
  );
  assert.deepEqual(unexpectedRequests(["api.github.com:80"]), [
    "api.github.com:80",
  ]);
});

test("the stand-in internet notes a request and refuses it", async () => {
  const internet = await standInInternet();
  try {
    const status = await new Promise((resolve, reject) => {
      const request = http.request({
        host: "127.0.0.1",
        port: internet.port,
        method: "CONNECT",
        path: "example.com:443",
      });
      request.on("connect", (response) => resolve(response.statusCode));
      request.on("response", (response) => resolve(response.statusCode));
      request.on("error", reject);
      request.end();
    });
    assert.equal(status, 503);
    assert.deepEqual(internet.asked, ["example.com:443"]);
  } finally {
    internet.close();
  }
});

test("waiting for something that never happens ends with its last answer", async () => {
  await assert.rejects(
    until(
      "a window",
      () => {
        throw new Error("not yet");
      },
      0.3,
    ),
    /Timed out waiting for a window.*not yet/,
  );
});

test("installers are tried on Windows and Linux for a change, and on both kinds of Mac every day", () => {
  const checks = workflow("installer-checks.yml");
  assert.match(checks, /^  schedule:\n    - cron: '\d+ \d+ \* \* \*'$/m);
  const [, daily, change] = /&& '([^']+)'\s+\|\| '([^']+)'\)/.exec(checks);
  assert.deepEqual(
    JSON.parse(daily).map((item) => item.platform),
    ["win", "mac", "linux"],
  );
  assert.deepEqual(
    JSON.parse(change).map((item) => item.platform),
    ["win", "linux"],
  );
  assert.match(
    checks,
    /node scripts\/verify-installer\.js \$\{\{ matrix\.platform \}\} release/,
  );
  assert.match(checks, /runs-on: macos-15-intel/);
  assert.doesNotMatch(checks, /contents: write|action-gh-release/);
});

test("no Suite installer is collected for a release before it has been tried on all systems", () => {
  const release = workflow("build-release.yml");
  const build = release.split("\n  build:\n")[1].split("\n  intel-mac:\n")[0];
  const tried = build.indexOf(
    "node scripts/verify-installer.js ${{ matrix.script }} release",
  );
  assert.ok(
    tried > build.indexOf("release:verify:mac"),
    "after the files are checked",
  );
  assert.ok(
    tried < build.indexOf("Upload verified platform build"),
    "before they are kept",
  );
  assert.match(
    release,
    /\n  intel-mac:\n[\s\S]*?needs: build\n    runs-on: macos-15-intel/,
  );
  assert.match(
    release,
    /\n  collect:\n[\s\S]*?needs: \[prepare, build, intel-mac\]/,
  );
});
