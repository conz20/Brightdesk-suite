"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { BUILTIN_LANGUAGES } = require("../src/language-service");

const readme = fs.readFileSync(path.join(__dirname, "..", "README.md"), "utf8");
const section = readme.split("### Languages\n")[1].split("\n### ")[0];

// Each table line holds up to three languages, as pairs of number and name.
const listed = section
  .split("\n")
  .filter((line) => /^\| \d+ \|/.test(line))
  .flatMap((line) => {
    const cells = line
      .split("|")
      .slice(1, -1)
      .map((cell) => cell.trim());
    return [cells.slice(0, 2), cells.slice(2, 4), cells.slice(4, 6)];
  })
  .filter(([number]) => number)
  .sort((a, b) => Number(a[0]) - Number(b[0]));

test("the README table lists every Suite language once, without repeating a name", () => {
  assert.deepEqual(
    listed.map(([, name]) => name).sort(),
    BUILTIN_LANGUAGES.map(({ name, nativeName }) =>
      name === nativeName ? name : `${name}: ${nativeName}`,
    ).sort(),
  );
});

test("the README number of languages matches the table and the Suite", () => {
  assert.deepEqual(
    listed.map(([number]) => Number(number)),
    BUILTIN_LANGUAGES.map((_, index) => index + 1),
  );
  assert.equal(
    Number(section.match(/are in (\d+) languages/)[1]),
    BUILTIN_LANGUAGES.length,
  );
});
