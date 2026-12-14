'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');

test('screenshot runner uses a fresh disposable profile and does not publish anything', () => {
  const runner = fs.readFileSync(path.join(root, 'scripts', 'capture-suite-screenshots.js'), 'utf8');
  assert.match(runner, /mkdtempSync\(path\.join\(os\.tmpdir\(\), 'brightdesk-screenshot-profile-'/);
  assert.match(runner, /BRIGHTDESK_SCREENSHOT_TEST_DATA_DIR/);
  assert.match(runner, /fs\.rmSync\(profileDir, \{ recursive: true, force: true \}\)/);
  assert.match(runner, /verifyScreenshotSet\(outputDir\)/);
  assert.match(runner, /BRIGHTDESK_SOURCE_COMMIT: sourceCommit/);
  assert.doesNotMatch(runner, /gh release create|createRelease|uploadReleaseAsset/);
});

test('screenshot capture opens and captures the real managed product windows', () => {
  const capture = fs.readFileSync(path.join(root, 'src', 'screenshot-capture.js'), 'utf8');
  const main = fs.readFileSync(path.join(root, 'src', 'main.js'), 'utf8');
  const runStart = capture.indexOf('async function runScreenshotCaptureTest');
  const runEnd = capture.indexOf('\nmodule.exports', runStart);
  const run = capture.slice(runStart, runEnd);
  assert.match(main, /openProductWindow:\s*async\s+applicationId\s*=>\s*\{/);
  assert.match(main, /productWindowManager\.open\(applicationId\)/);
  assert.match(run, /openProductWindow\(target\.appId\)/);
  assert.match(run, /captureWindow = activeProductWindow/);
  assert.match(run, /captureWindow\.webContents\.capturePage\(undefined, \{ stayHidden: true \}\)/);
  assert.doesNotMatch(run, /switchToProduct/);
  assert.match(run, /assertScreenshotSize\(size, target\.productName\)/);
});

test('screenshot evidence runs on same-repository PRs and main pushes with the exact source SHA', () => {
  const workflow = fs.readFileSync(path.join(root, '.github', 'workflows', 'ci.yml'), 'utf8');
  const manifest = require('../package.json');
  assert.equal(manifest.scripts['capture:screenshots'], 'node scripts/capture-suite-screenshots.js');
  assert.ok(workflow.includes("github.event_name == 'pull_request'"));
  assert.ok(workflow.includes('github.event.pull_request.head.repo.full_name == github.repository'));
  assert.ok(workflow.includes('ref: ${{ github.event.pull_request.head.sha || github.sha }}'));
  assert.ok(workflow.includes('BRIGHTDESK_SOURCE_COMMIT: ${{ github.event.pull_request.head.sha || github.sha }}'));
  assert.ok(workflow.includes("github.event_name == 'push' && github.ref == 'refs/heads/main'"));
  assert.match(workflow, /actions\/upload-artifact@[a-f0-9]{40}/);
  assert.match(workflow, /retention-days: 14/);
  assert.ok(workflow.includes("continue-on-error: ${{ github.event_name == 'push' }}"));
  const runner = fs.readFileSync(path.join(root, 'scripts', 'capture-suite-screenshots.js'), 'utf8');
  assert.match(runner, /BRIGHTDESK_SOURCE_COMMIT: sourceCommit/);
  const capture = fs.readFileSync(path.join(root, 'src', 'screenshot-capture.js'), 'utf8');
  assert.match(capture, /process\.env\.BRIGHTDESK_SOURCE_COMMIT/);
});


test('screenshot-only Suite and product windows use hidden 1600 by 900 capture settings', () => {
  const main = fs.readFileSync(path.join(root, 'src', 'main.js'), 'utf8');
  assert.equal((main.match(/const screenshotCapture = process\.env\.BRIGHTDESK_SCREENSHOT_CAPTURE_TEST === '1'/g) || []).length, 2);
  assert.equal((main.match(/width: screenshotCapture \? 1600 : 1440/g) || []).length, 2);
  assert.equal((main.match(/height: screenshotCapture \? 900 : 920/g) || []).length, 2);
  assert.ok(main.includes('show: screenshotCapture ? false : show'));
  assert.ok(main.includes('show: !screenshotCapture'));
  assert.equal((main.match(/offscreen: screenshotCapture \? \{ deviceScaleFactor: 1 \} : false/g) || []).length, 2);
  assert.equal((main.match(/backgroundThrottling: !screenshotCapture/g) || []).length, 2);
  assert.equal((main.match(/paintWhenInitiallyHidden: true/g) || []).length, 2);
});
