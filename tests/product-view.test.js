"use strict";

// Home and Apps show the products as a grid or as a list. The grid is the normal one.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { JSDOM, VirtualConsole } = require("jsdom");
const catalog = require("../src/app-catalog");

const PAGE = path.join(__dirname, "..", "src", "index.html");
const KEY = "brightdesk-product-view-v1";
const INSTALLED = { pages: "0.1.0", notes: "0.1.2" };

async function openSuite(stored = new Map()) {
  const problems = [];
  const calls = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on("jsdomError", (error) =>
    problems.push(error.detail?.message || error.message),
  );
  virtualConsole.on("error", (...values) =>
    problems.push(values.map(String).join(" ")),
  );
  const replies = {
    getVersion: "0.1.0",
    listLanguagePacks: {
      available: [],
      installed: [],
      spellCheckerLanguages: [],
    },
    listDictionaries: [],
    listDictionaryCatalogue: [],
    listProducts: Object.fromEntries(
      catalog.map(({ id }) => [
        id,
        {
          installed: id in INSTALLED,
          version: INSTALLED[id] ?? null,
          running: false,
        },
      ]),
    ),
    getUpdateSettings: { mode: "manual" },
    findUpdates: { suite: null, products: {}, failed: 0 },
    openApplication: { opened: true },
  };
  const dom = await JSDOM.fromFile(PAGE, {
    url: pathToFileURL(PAGE).href,
    runScripts: "dangerously",
    resources: "usable",
    virtualConsole,
    beforeParse(window) {
      window.structuredClone = structuredClone;
      Object.defineProperty(window, "localStorage", {
        value: {
          getItem: (key) => stored.get(key) ?? null,
          setItem: (key, value) => stored.set(key, String(value)),
          removeItem: (key) => stored.delete(key),
        },
      });
      window.brightdesk = new Proxy(
        { launchAppId: null },
        {
          get: (target, key) => {
            if (key in target) return target[key];
            if (String(key).startsWith("on")) return () => () => {};
            return (...values) => {
              calls.push([key, ...values]);
              return Promise.resolve(replies[key] ?? null);
            };
          },
        },
      );
    },
  });
  if (dom.window.document.readyState !== "complete")
    await new Promise((resolve) =>
      dom.window.addEventListener("load", resolve, { once: true }),
    );
  await new Promise((resolve) => setTimeout(resolve, 50));
  const { document } = dom.window;
  return {
    dom,
    document,
    problems,
    calls,
    stored,
    grid: document.getElementById("app-manager-grid"),
    button: (view) => document.querySelector(`[data-product-view="${view}"]`),
  };
}

test("the grid is the normal view, and the list is only used after it is chosen", async () => {
  const { dom, grid, button, stored, problems } = await openSuite();
  try {
    assert.equal(grid.classList.contains("list-view"), false);
    assert.equal(button("grid").getAttribute("aria-pressed"), "true");
    assert.equal(stored.has(KEY), false);
    button("list").click();
    assert.equal(grid.classList.contains("list-view"), true);
    assert.equal(button("list").getAttribute("aria-pressed"), "true");
    assert.equal(button("grid").getAttribute("aria-pressed"), "false");
    button("grid").click();
    assert.equal(grid.classList.contains("list-view"), false);
    assert.deepEqual(problems, []);
  } finally {
    dom.window.close();
  }
});

test("the choice is remembered the next time the Suite opens, and holds for Apps too", async () => {
  const stored = new Map();
  const first = await openSuite(stored);
  first.button("list").click();
  first.dom.window.close();
  const { dom, document, grid } = await openSuite(stored);
  try {
    assert.equal(grid.classList.contains("list-view"), true);
    document.getElementById("app-centre-nav").click();
    assert.equal(grid.classList.contains("list-view"), true);
    assert.equal(grid.querySelectorAll(".app-card").length, 2);
  } finally {
    dom.window.close();
  }
});

test("a saved choice that makes no sense gives the grid", async () => {
  const { dom, grid } = await openSuite(new Map([[KEY, "sideways"]]));
  try {
    assert.equal(grid.classList.contains("list-view"), false);
  } finally {
    dom.window.close();
  }
});

test("the list keeps the order, the versions, the buttons and the three dots menu", async () => {
  const { dom, grid, button, calls } = await openSuite();
  const facts = () =>
    [...grid.querySelectorAll(".app-card")].map((card) => [
      card.dataset.appId,
      card.querySelector(".module-version").textContent,
      [...card.querySelectorAll("button")].map((item) => item.textContent),
      card.querySelector(".app-card-menu-wrap").hidden,
    ]);
  try {
    const before = facts();
    assert.deepEqual(
      before.map(([id]) => id),
      catalog.map(({ id }) => id),
    );
    assert.equal(before[0][1], "Version 0.1.0");
    button("list").click();
    assert.deepEqual(facts(), before);
    grid.querySelector('[data-app-id="notes"] .app-card-footer button').click();
    assert.ok(
      calls.some(([name, id]) => name === "openApplication" && id === "notes"),
    );
  } finally {
    dom.window.close();
  }
});

test("Home says which version of the Suite this is", async () => {
  const { dom, document } = await openSuite();
  try {
    assert.equal(
      document.getElementById("suite-version").textContent,
      "Brightdesk Office Suite · Version 0.1.0",
    );
  } finally {
    dom.window.close();
  }
});

test("in the list, only the message row is placed, not the words inside a download", () => {
  const css = fs.readFileSync(path.join(__dirname, "..", "src", "suite-shell.css"), "utf8");
  const placed = css.split("\n").filter((line) => /\.list-view .*grid-area: note/.test(line));
  assert.equal(placed.length, 1);
  assert.match(placed[0], /\.app-card > \.app-card-message \{/);
});
