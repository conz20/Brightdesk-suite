"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const { cutPower } = require("../scripts/verify-installed-suite");

const program = () =>
  spawn(process.execPath, ["-e", "setInterval(() => {}, 1000)"], {
    stdio: "ignore",
    detached: process.platform !== "win32",
  });
const isGone = (child) => child.exitCode !== null || child.signalCode !== null;

test("the program is ended, and ending it twice is fine", async () => {
  const child = program();
  await cutPower(child);
  assert.ok(isGone(child));
  await cutPower(child, {
    kill: () => assert.fail("it has already ended"),
  });
});

test("an error from the system is fine when the program did end", async () => {
  const child = program();
  await cutPower(child, {
    kill() {
      child.kill("SIGKILL");
      throw new Error("Command failed: taskkill");
    },
  });
  assert.ok(isGone(child));
});

test("a program that stays open is still an error, with the reason", async () => {
  const child = program();
  try {
    await assert.rejects(
      cutPower(child, {
        seconds: 0.3,
        kill() {
          throw new Error("Access is denied.");
        },
      }),
      /The Suite did not end\. Access is denied\./,
    );
    assert.ok(!isGone(child));
  } finally {
    child.kill("SIGKILL");
  }
});
