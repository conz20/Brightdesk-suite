'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { BUILTIN_LANGUAGES } = require('../src/language-service');
const { setSpellingLanguage } = require('../src/suite-spelling');
const { files } = require('../src/spelling/files.json');

const sha256 = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const choose = (t, proofingCode, platform, available = []) => {
  const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'suite-spelling-'));
  t.after(() => fs.rmSync(userData, { recursive: true, force: true }));
  let set = null;
  const session = { availableSpellCheckerLanguages: available, setSpellCheckerLanguages: codes => { set = codes; } };
  const code = setSpellingLanguage({ session, proofingCode, userData, platform, warn: () => {} });
  const folder = path.join(userData, 'Dictionaries');
  return { code, set, placed: fs.existsSync(folder) ? fs.readdirSync(folder) : [], folder };
};

test('each kind of English uses its own list, and the list is the recorded file', t => {
  for (const [asked, used] of [['en', 'en-US'], ['en-AU', 'en-AU'], ['en-GB', 'en-GB'], ['en-CA', 'en-CA'], ['en-ZA', 'en-GB']]) {
    const seen = choose(t, asked, 'linux');
    assert.equal(seen.code, used);
    assert.deepEqual(seen.set, [used]);
    assert.equal(seen.placed.length, 1);
    assert.equal(sha256(path.join(seen.folder, seen.placed[0])), files[seen.placed[0]]);
  }
});

test('a language with a list is checked, and only its list is put in place', t => {
  const seen = choose(t, 'pl', 'linux');
  assert.deepEqual([seen.code, seen.set, seen.placed], ['pl', ['pl'], ['pl-PL-3-0.bdic']]);
});

test('a language without a list is not checked with the list of another one', t => {
  assert.deepEqual([choose(t, 'fi', 'linux', ['fi']).code, choose(t, 'fi', 'linux', ['fi']).set], [null, []]);
  assert.equal(choose(t, 'fi', 'win32', ['fi']).code, 'fi', 'Windows may have one of its own');
  assert.equal(choose(t, 'fi', 'win32', []).code, null);
});

test('31 of the 60 languages of the menus have a list', t => {
  const withList = BUILTIN_LANGUAGES.filter(language => choose(t, language.proofingCode, 'linux').code);
  assert.equal(BUILTIN_LANGUAGES.length, 60);
  assert.equal(withList.length, 31);
});
