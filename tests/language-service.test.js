const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {
  BUILTIN_LANGUAGES,
  BASE_TRANSLATION_KEYS,
  SUITE_TRANSLATION_KEYS,
  validateLanguagePack,
  getBuiltinLanguage,
} = require("../src/language-service");

test("language catalogue contains English plus additional installable languages", () => {
  assert.deepEqual(
    BUILTIN_LANGUAGES.map((language) => language.code),
    [
      "en-AU",
      "en-US",
      "en-GB",
      "en-CA",
      "en-NZ",
      "en-IE",
      "en-ZA",
      "en-IN",
      "en-SG",
      "fr-FR",
      "de-DE",
      "es-ES",
      "ar-SA",
      "zh-CN",
      "zh-TW",
      "hi-IN",
      "id-ID",
      "it-IT",
      "ja-JP",
      "ko-KR",
      "pt-BR",
      "ru-RU",
      "tr-TR",
      "vi-VN",
      "nl-NL",
      "pl-PL",
      "uk-UA",
      "sv-SE",
      "el-GR",
      "cs-CZ",
      "th-TH",
      "bn-BD",
      "ms-MY",
      "fil-PH",
      "ur-PK",
      "ta-IN",
      "fa-IR",
      "he-IL",
      "sw-KE",
      "am-ET",
      "ha-NG",
      "yo-NG",
      "pa-IN",
      "mr-IN",
      "te-IN",
      "gu-IN",
      "kn-IN",
      "ml-IN",
      "ro-RO",
      "hu-HU",
      "da-DK",
      "fi-FI",
      "nb-NO",
      "sk-SK",
      "my-MM",
      "km-KH",
      "ne-NP",
      "si-LK",
      "zu-ZA",
      "ig-NG",
    ],
  );
  assert.equal(getBuiltinLanguage("en-AU").isDefault, true);
  assert.equal(getBuiltinLanguage("fr-FR").proofingCode, "fr");
  assert.equal(getBuiltinLanguage("../fr-FR"), null);
});

test("bundled language packs validate and include the core display labels", () => {
  for (const language of BUILTIN_LANGUAGES) {
    const file = path.join(__dirname, "..", "src", "languages", language.file);
    const pack = validateLanguagePack(
      JSON.parse(fs.readFileSync(file, "utf8")),
    );
    assert.equal(pack.code, language.code);
    assert.ok(pack.translations["language.title"]);
    assert.ok(Object.keys(pack.translations).length >= 100);
    assert.deepEqual(
      SUITE_TRANSLATION_KEYS.filter((key) => !pack.translations[key]?.trim()),
      [],
      `${language.code} must have every word of the Suite`,
    );
    // The older product screens were only ever translated into the first four languages.
    if ((language.code.startsWith("en-") || ["fr-FR", "de-DE", "es-ES"].includes(language.code)))
      assert.deepEqual(
        BASE_TRANSLATION_KEYS.filter(
          (key) => typeof pack.translations[key] !== "string",
        ),
        [],
      );
  }
});

test("invalid language packs are rejected safely", () => {
  assert.throws(
    () =>
      validateLanguagePack({
        code: "../bad",
        name: "Bad",
        nativeName: "Bad",
        translations: {},
      }),
    /code is invalid/,
  );
  assert.throws(
    () =>
      validateLanguagePack({
        code: "fr-FR",
        name: "French",
        nativeName: "Français",
        translations: {},
      }),
    /between 10 and 1,000/,
  );
  const badTranslations = Object.fromEntries(
    Array.from({ length: 10 }, (_, index) => [`key${index}`, "valid"]),
  );
  badTranslations.key9 = 123;
  assert.throws(
    () =>
      validateLanguagePack({
        code: "fr-FR",
        name: "French",
        nativeName: "Français",
        translations: badTranslations,
      }),
    /invalid translation entry/,
  );
});

const readPack = (code) =>
  JSON.parse(
    fs.readFileSync(
      path.join(__dirname, "..", "src", "languages", `${code}.json`),
      "utf8",
    ),
  );
const blanks = (text) => (text.match(/\{\w+\}/g) || []).sort();

test("every language keeps the blanks that are filled in, such as a name or a version", () => {
  const english = readPack("en-AU").translations;
  for (const { code } of BUILTIN_LANGUAGES) {
    const { translations } = readPack(code);
    for (const key of SUITE_TRANSLATION_KEYS)
      assert.deepEqual(
        blanks(translations[key]),
        blanks(english[key]),
        `${code} ${key}`,
      );
  }
});

test("whole sentences are really translated, and Arabic, Hebrew, Persian and Urdu are written from right to left", () => {
  const english = readPack("en-AU").translations;
  const rightToLeft = ["ar-SA", "fa-IR", "he-IL", "ur-PK"];
  // English variants are English on purpose; english-variants.test.js checks them word for word.
  for (const { code } of BUILTIN_LANGUAGES.filter((language) => !language.code.startsWith("en-"))) {
    const pack = readPack(code);
    const same = SUITE_TRANSLATION_KEYS.filter(
      (key) =>
        english[key].split(" ").length > 3 &&
        pack.translations[key] === english[key],
    );
    assert.deepEqual(same, [], code);
    assert.equal(
      pack.direction || "ltr",
      rightToLeft.includes(code) ? "rtl" : "ltr",
      code,
    );
  }
});
