"use strict";

// Remembers where the Suite window was, how large it was, and its light or dark appearance.
// One small file on this computer. A missing or damaged file means the normal size and the light look.

const fs = require("node:fs");
const path = require("node:path");

const DEFAULT_SIZE = Object.freeze({ width: 1440, height: 920 });
const MIN_SIZE = Object.freeze({ width: 980, height: 680 });
const APPEARANCES = Object.freeze(["light", "dark", "system"]);
// This much of the title bar must be on a screen, so that the window can always be moved.
const REACHABLE = Object.freeze({ width: 120, height: 32 });

function normalizeAppearance(value) {
  return APPEARANCES.includes(value) ? value : "light";
}

function readState(file) {
  try {
    const saved = JSON.parse(fs.readFileSync(file, "utf8"));
    return saved && typeof saved === "object" ? saved : {};
  } catch (error) {
    if (error.code !== "ENOENT")
      console.warn(
        "The window settings could not be read. Using the normal ones.",
        error.message,
      );
    return {};
  }
}

function writeState(file, changes) {
  const next = { ...readState(file), ...changes };
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temporary = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(temporary, `${JSON.stringify(next, null, 2)}\n`, {
    mode: 0o600,
  });
  fs.renameSync(temporary, file);
  return next;
}

function isReachable({ x, y, width }, areas) {
  return areas.some((area) => {
    const visibleWidth =
      Math.min(x + width, area.x + area.width) - Math.max(x, area.x);
    return (
      visibleWidth >= REACHABLE.width &&
      y >= area.y &&
      y <= area.y + area.height - REACHABLE.height
    );
  });
}

// "areas" are the usable parts of the connected screens, the main screen first.
function chooseBounds(saved, areas) {
  const [main] = areas;
  const fit = (value, key) =>
    Math.max(MIN_SIZE[key], Math.min(Math.round(value), main[key]));
  const bounds = saved?.bounds;
  const complete = ["x", "y", "width", "height"].every((key) =>
    Number.isFinite(bounds?.[key]),
  );
  if (!complete)
    return {
      width: fit(DEFAULT_SIZE.width, "width"),
      height: fit(DEFAULT_SIZE.height, "height"),
    };
  const wanted = {
    x: Math.round(bounds.x),
    y: Math.round(bounds.y),
    width: Math.max(MIN_SIZE.width, Math.round(bounds.width)),
    height: Math.max(MIN_SIZE.height, Math.round(bounds.height)),
  };
  // The screen it was on may be gone. Without a place, the window opens in the middle of the main screen.
  return isReachable(wanted, areas)
    ? wanted
    : {
        width: fit(wanted.width, "width"),
        height: fit(wanted.height, "height"),
      };
}

module.exports = {
  APPEARANCES,
  DEFAULT_SIZE,
  MIN_SIZE,
  chooseBounds,
  normalizeAppearance,
  readState,
  writeState,
};
