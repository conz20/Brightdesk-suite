"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { checkRuntime } = require("../scripts/check-node24.js");
const manifest = require("../package.json");

test("runtime check passes only on the exact pinned version", () => {
  assert.equal(checkRuntime("26.14.0", "26.14.0").ok, true);
  assert.equal(checkRuntime("26.14.0", "26.14.1").ok, false);
  assert.equal(checkRuntime("26.14.0", "24.23.0").ok, false);
});

test("mismatch message names the required and current versions", () => {
  const result = checkRuntime("26.14.0", "22.1.0");
  assert.match(result.message, /requires Node\.js 26\.14\.0 exactly/);
  assert.match(result.message, /Current runtime: v22\.1\.0/);
});

test("missing engines.node is reported, not replaced by a hard-coded version", () => {
  for (const expected of [undefined, "", "   "]) {
    const result = checkRuntime(expected, "26.14.0");
    assert.equal(result.ok, false);
    assert.match(result.message, /engines\.node" is missing/);
    assert.doesNotMatch(result.message, /\d+\.\d+\.\d+/);
  }
});

test("CLI exit code follows package.json engines.node for the running Node", () => {
  const script = path.join(__dirname, "..", "scripts", "check-node24.js");
  const run = spawnSync(process.execPath, [script], {
    encoding: "utf8",
    env: {},
  });
  const shouldPass = process.versions.node === manifest.engines.node;
  assert.equal(run.status, shouldPass ? 0 : 1, run.stderr || run.stdout);
});
