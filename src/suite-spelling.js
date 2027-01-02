'use strict';

// The spelling language chosen in Settings, on Windows and Linux. The word lists come with the Suite, so nothing is
// downloaded. Each list is put where the checker looks when its language is chosen. macOS uses its own checker.
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { placeSpellingList } = require('./more-spelling');
const { files } = require('./spelling/files.json');

const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');

const ENGLISH = Object.keys(files).map(name => name.slice(0, 5));

// Gives the English that has a list, or null for another language. "en" is the English of the United States, and a
// kind of English without a list of its own, such as that of South Africa, uses the British one. Chinese and Japanese
// have no words a list can check, so English words in such a text are checked instead.
function englishFor(proofingCode) {
  if (/^(en$|ja\b|zh\b)/i.test(proofingCode)) return 'en-US';
  if (!/^en-/i.test(proofingCode)) return null;
  return ENGLISH.includes(proofingCode) ? proofingCode : 'en-GB';
}

function placeEnglishList(userData, english, warn = console.warn) {
  const name = Object.keys(files).find(file => file.startsWith(`${english}-`));
  const target = path.join(userData, 'Dictionaries', name);
  try {
    if (fs.existsSync(target) && sha256(fs.readFileSync(target)) === files[name]) return true;
    const bytes = fs.readFileSync(path.join(__dirname, 'spelling', name));
    if (sha256(bytes) !== files[name]) throw new Error('the copy in this installation is damaged');
    fs.mkdirSync(path.dirname(target), { recursive: true });
    const half = `${target}.${process.pid}.tmp`;
    fs.writeFileSync(half, bytes);
    fs.renameSync(half, target);
    return true;
  } catch (error) {
    warn(`The spelling list ${name} could not be put in place: ${error.message}`);
    return false;
  }
}

// Sets the language of the checker. Gives its code, or null when there is no list for it. Then nothing is checked,
// so words are never marked with the list of another language.
function setSpellingLanguage({ session, proofingCode, userData, platform = process.platform, warn }) {
  const english = englishFor(proofingCode);
  const own = english ? placeEnglishList(userData, english, warn) : placeSpellingList(userData, proofingCode, warn);
  // Windows also has word lists of its own. Linux has none, and downloading them is blocked.
  const elsewhere = platform === 'win32' && (session.availableSpellCheckerLanguages || []).includes(proofingCode);
  const code = own ? english || proofingCode : elsewhere ? proofingCode : null;
  session.setSpellCheckerLanguages(code ? [code] : []);
  return code;
}

module.exports = { setSpellingLanguage };
