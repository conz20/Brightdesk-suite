"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { buildDownloadPage } = require("../scripts/build-download-page");
const { computerOf, installersIn, latestRelease, offersFor } = require("../website/download/download");

const root = path.join(__dirname, "..");
const PRODUCTS = [
  "Pages",
  "Sheets",
  "Decks",
  "Notes",
  "Database",
  "Forms",
  "Lists",
  "Planner",
  "To-Do",
  "Workspace",
];

const file = (name, repository = "Brightdesk-Sheets") => ({
  name,
  size: 210_000_000,
  browser_download_url: `https://github.com/conz20/${repository}/releases/download/v0.1.0/${name}`,
});

test("the page has the Suite and exactly the ten products, each with its own unchanged icon", () => {
  const page = buildDownloadPage();
  const repositories = [...page.matchAll(/data-repository="([^"]+)"/g)].map(
    (found) => found[1],
  );
  assert.deepEqual(repositories, [
    "Brightdesk-suite",
    ...PRODUCTS.map((name) => `Brightdesk-${name}`),
  ]);
  for (const name of PRODUCTS) {
    const icon = fs
      .readFileSync(
        path.join(root, "assets/icons", `${name.toLowerCase()}.svg`),
      )
      .toString("base64");
    const part = page.slice(
      page.indexOf(`data-repository="Brightdesk-${name}"`),
    );
    assert.ok(
      part.slice(0, part.indexOf("</li>")).includes(icon),
      `${name} should show its own icon`,
    );
  }
});

test("the built page is one file and names only GitHub and the Microsoft Store", () => {
  const page = buildDownloadPage();
  assert.doesNotMatch(
    page,
    /(?:src|href)="(?!data:|https:\/\/github\.com\/conz20)/,
  );
  const addresses = new Set(
    [...page.matchAll(/https?:\/\/([a-z0-9.-]+)/g)].map((found) => found[1]),
  );
  assert.deepEqual([...addresses].sort(), ["api.github.com", "apps.microsoft.com", "github.com"]);
});

const release = {
  assets: [
    "Brightdesk-Setup-0.1.0-x64.exe",
    "Brightdesk-0.1.0-universal.dmg",
    "Brightdesk-0.1.0-universal.pkg",
    "brightdesk-0.1.0-amd64.deb",
    "brightdesk-0.1.0-x86_64.AppImage",
    "SHA256SUMS.txt",
  ].map((name) => file(name)),
};
const offered = (computer, more = {}, signed) =>
  offersFor(
    { repository: "Brightdesk-Sheets", release, ...more },
    computer,
    signed,
  ).map((offer) => offer.url.split("/").pop());

test("Windows is offered from the Microsoft Store only, never as an unsigned file", () => {
  assert.deepEqual(offered("windows"), []);
  assert.deepEqual(offered("windows", { store: "9NBLGGH4NNS1" }), [
    "9NBLGGH4NNS1",
  ]);
  assert.deepEqual(offered("windows", { store: "../elsewhere" }), []);
});

test("the Mac installer is offered only when it is signed", () => {
  assert.deepEqual(offered("mac", {}, false), []);
  // Until the owner has an Apple membership this must stay off.
  assert.deepEqual(offered("mac"), []);
  assert.deepEqual(offered("mac", {}, true), [
    "Brightdesk-0.1.0-universal.dmg",
  ]);
});

test("Linux is offered the release's own files", () => {
  assert.deepEqual(offered("linux"), [
    "brightdesk-0.1.0-amd64.deb",
    "brightdesk-0.1.0-x86_64.AppImage",
  ]);
});

test("the page never tells anyone to get past a security warning", () => {
  assert.doesNotMatch(
    buildDownloadPage(),
    /open anyway|run anyway|more info|privacy (?:&amp;|and) security|system settings|quarantine|terminal/i,
  );
});

test("a file kept anywhere else is never offered", () => {
  const elsewhere = {
    ...file("a.deb"),
    browser_download_url: "https://example.com/a.deb",
  };
  assert.deepEqual(
    installersIn(
      { assets: [elsewhere, file("a.deb", "Brightdesk-Decks")] },
      "Brightdesk-Sheets",
      "linux",
    ),
    [],
  );
});

test("no release, no answer and a strange version are told apart, and none of them offers a file", async () => {
  const answer = (status, body) => async () => ({
    status,
    ok: status === 200,
    json: async () => body,
  });
  assert.equal(
    (await latestRelease("Brightdesk-Sheets", answer(404))).state,
    "unreleased",
  );
  assert.equal(
    (await latestRelease("Brightdesk-Sheets", answer(403))).state,
    "unknown",
  );
  assert.equal(
    (
      await latestRelease(
        "Brightdesk-Sheets",
        answer(200, { tag_name: "test" }),
      )
    ).state,
    "unknown",
  );
  assert.equal(
    (
      await latestRelease("Brightdesk-Sheets", async () =>
        Promise.reject(new Error("offline")),
      )
    ).state,
    "unknown",
  );
  assert.equal(
    (
      await latestRelease(
        "Brightdesk-Sheets",
        answer(200, { tag_name: "v0.1.0" }),
      )
    ).state,
    "ready",
  );
});

test("the visitor's computer is recognised, and a phone is not taken for one", () => {
  assert.equal(
    computerOf({ platform: "Win32", userAgent: "Windows NT 10.0" }),
    "windows",
  );
  assert.equal(
    computerOf({ platform: "MacIntel", userAgent: "Macintosh" }),
    "mac",
  );
  assert.equal(
    computerOf({ platform: "Linux x86_64", userAgent: "X11; Linux x86_64" }),
    "linux",
  );
  assert.equal(
    computerOf({
      platform: "MacIntel",
      userAgent: "Macintosh",
      maxTouchPoints: 5,
    }),
    null,
  );
  assert.equal(
    computerOf({ platform: "Linux armv8l", userAgent: "Linux; Android 16" }),
    null,
  );
});
