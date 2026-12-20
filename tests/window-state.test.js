"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const {
  chooseBounds,
  normalizeAppearance,
  readState,
  writeState,
} = require("../src/window-state");
const { assertMainWindowReady } = require("../src/startup-smoke");

const laptop = { x: 0, y: 25, width: 1366, height: 743 };
const large = { x: 0, y: 0, width: 2560, height: 1400 };
const left = { x: -1920, y: 0, width: 1920, height: 1080 };
const saved = (bounds) => ({ bounds });

test("the first window is the normal size, or smaller when the screen is smaller", () => {
  assert.deepEqual(chooseBounds({}, [large]), { width: 1440, height: 920 });
  assert.deepEqual(chooseBounds({}, [laptop]), { width: 1366, height: 743 });
});

test("the window comes back where it was, also on a second screen", () => {
  const place = { x: -1800, y: 60, width: 1200, height: 800 };
  assert.deepEqual(chooseBounds(saved(place), [large, left]), place);
});

test("a window whose screen is gone, or whose title bar is out of reach, opens on the main screen", () => {
  assert.deepEqual(
    chooseBounds(saved({ x: -1800, y: 60, width: 1200, height: 800 }), [large]),
    { width: 1200, height: 800 },
  );
  assert.deepEqual(
    chooseBounds(saved({ x: 100, y: -300, width: 1200, height: 800 }), [large]),
    { width: 1200, height: 800 },
  );
  assert.deepEqual(
    chooseBounds(saved({ x: 2500, y: 0, width: 1200, height: 800 }), [large]),
    { width: 1200, height: 800 },
  );
});

test("damaged values are not used", () => {
  assert.deepEqual(
    chooseBounds(saved({ x: "a", y: 0, width: 1200, height: 800 }), [large]),
    { width: 1440, height: 920 },
  );
  for (const value of [undefined, "purple", null, () => {}])
    assert.equal(normalizeAppearance(value), "light");
  for (const value of ["light", "dark", "system"])
    assert.equal(normalizeAppearance(value), value);
});

test("saving the size keeps the appearance, and a damaged file starts again", () => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "brightdesk-window-"));
  const file = path.join(folder, "deeper", "window-state.json");
  try {
    assert.deepEqual(readState(file), {});
    writeState(file, { appearance: "dark" });
    writeState(file, { maximized: true });
    assert.deepEqual(readState(file), { appearance: "dark", maximized: true });
    fs.writeFileSync(file, '{"appearance":');
    assert.deepEqual(readState(file), {});
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
});

test("the start-up check expects the title that the window really has", () => {
  const html = fs.readFileSync(
    path.join(__dirname, "..", "src", "index.html"),
    "utf8",
  );
  const title = /<title>([^<]+)<\/title>/.exec(html)[1];
  assert.equal(
    assertMainWindowReady({
      title,
      hasSidebar: true,
      hasAppManager: true,
      hasLanguageManager: true,
    }),
    true,
  );
});
