'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const normaliseGitUrl = value => value.replace(/^git\+ssh:\/\/git@github\.com\//, 'git+https://github.com/');

const root = path.resolve(__dirname, '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');
const packageJson = JSON.parse(read('package.json'));
const packageLock = JSON.parse(read('package-lock.json'));
const voiceRevision = 'd4e58376eee41178a3e6e9a25a738945d897b46d';
const dependency = `git+https://github.com/conz20/Brightdesk-Voice.git#${voiceRevision}`;

test('Suite pins the exact immutable shared Brightdesk Voice revision', () => {
  assert.equal(normaliseGitUrl(packageJson.dependencies['@brightdesk/voice']), dependency);
  assert.equal(normaliseGitUrl(packageLock.packages[''].dependencies['@brightdesk/voice']), dependency);
  assert.equal(normaliseGitUrl(packageLock.packages['node_modules/@brightdesk/voice'].resolved), dependency);
});

test('Suite main process owns and disposes the local voice manager', () => {
  const main = read('src/main.js');
  assert.match(main, /require\('@brightdesk\/voice\/electron\/voice-manager'\)/);
  assert.match(main, /createVoiceManagerHost\(/);
  assert.match(main, /getMainWindow:\s*\(\)\s*=>\s*mainWindow/);
  assert.match(main, /voiceManagerHost\?\.dispose\(\)/);
});

test('isolated Suite preload exposes the fixed manager launch operation', () => {
  assert.match(
    read('src/preload.js'),
    /openVoiceConversion:\s*\(\)\s*=>\s*ipcRenderer\.invoke\('brightdesk:voice-conversion:open-manager'\)/
  );
});

test('Suite keeps the Voice conversion entry in the page, hidden from the side bar', () => {
  assert.match(read('src/index.html'), /id="voice-conversion-nav"[^>]* hidden>/);
  assert.match(read('src/index.html'), /aria-label="Voice conversion"[^>]*>\s*<img[^>]*assets\/icons\/voice\.svg[^>]*>\s*<span><b[^>]*>Voice<\/b>/);
  assert.match(read('src/app.js'), /window\.brightdesk\.openVoiceConversion\(\)/);
});

test('Suite installer includes the staged native RVC runtime as an extra resource', () => {
  const build = packageJson.build;
  assert.ok(Array.isArray(build.extraResources));
  assert.ok(build.extraResources.some(item =>
    item.from === 'release/voice-native-host' && item.to === 'native-host'
  ));
  assert.match(packageJson.scripts['native:build'], /prepare-voice-native\.js/);
  assert.match(packageJson.scripts['verify:voice-native'], /verify-native-voice-runtime\.js/);
});

test('Suite licence verifier enforces the pinned native runtime and consent notice', () => {
  const verifier = read('scripts/verify-licenses.js');
  assert.match(verifier, /requiredVoiceDependency/);
  assert.match(verifier, /installedVoiceDependency/);
  assert.match(verifier, /source voice locally before conversion/);
});

test('Suite Voice validation builds the Suite shell without private product submodule credentials', () => {
  const workflow = read('.github/workflows/voice-conversion-validation.yml');
  assert.doesNotMatch(workflow, /BRIGHTDESK_PROJECT_TOKEN/);
  assert.doesNotMatch(workflow, /git submodule update --init --recursive/);
  assert.doesNotMatch(workflow, /npm run verify:product-sources/);
  assert.match(workflow, /npm ci --workspaces=false --no-audit --no-fund/);
  assert.match(workflow, /npm run native:build/);
  assert.match(workflow, /electron-builder --linux AppImage deb --x64 --publish never/);
});
