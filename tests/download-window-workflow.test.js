"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const workflow = read(".github/workflows/download-window.yml");
const check = read("tests/window/download-window.cjs");

test("the download buttons are pressed in the real window on Windows, macOS and Linux", () => {
  for (const runner of ["windows-latest", "macos-latest", "ubuntu-latest"])
    assert.ok(workflow.includes(`runner: ${runner}`), runner);
  assert.match(workflow, /electron .*tests\/window\/download-window\.cjs/);
  for (const button of ["Install", "Cancel", "Try again", "Open installer"])
    assert.ok(check.includes(`press("${button}")`), button);
});

test("the window check runs when a part of the download window changes, and every part exists", () => {
  const paths = [...workflow.matchAll(/^ {6}- "([^"]+)"$/gm)].map(
    ([, file]) => file,
  );
  for (const part of [
    "src/app.js",
    "src/main.js",
    "src/preload.js",
    "src/product-delivery.js",
    "src/resource-delivery/**",
    "src/suite-shell.css",
    "tests/window/**",
  ])
    assert.ok(paths.includes(part), part);
  for (const file of paths)
    assert.ok(fs.existsSync(path.join(root, file.replace("/**", ""))), file);
});

test("the window check uses a key made for the run and no secret, and publishes nothing", () => {
  assert.match(check, /generateKeyPairSync\("ed25519"\)/);
  assert.doesNotMatch(check, /PRIVATE KEY|process\.env/);
  assert.doesNotMatch(workflow, /secrets\./);
  assert.match(workflow, /permissions:\n {2}contents: read\n/);
});
