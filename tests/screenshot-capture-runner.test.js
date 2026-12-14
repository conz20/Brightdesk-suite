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
  assert.doesNotMatch(runner, /gh release create|createRelease|uploadReleaseAsset/);
});

test('screenshot capture is required CI evidence on pull requests and main pushes', () => {
  const workflow = fs.readFileSync(path.join(root, '.github', 'workflows', 'ci.yml'), 'utf8');
  const manifest = require('../package.json');
  assert.equal(manifest.scripts['capture:screenshots'], 'node scripts/capture-suite-screenshots.js');
  assert.match(workflow, /github\.event_name == 'pull_request' \|\| \(github\.event_name == 'push' && github\.ref == 'refs\/heads\/main'\)/);
  assert.match(workflow, /actions\/upload-artifact@[a-f0-9]{40}/);
  assert.match(workflow, /retention-days: 14/);
  assert.doesNotMatch(workflow, /continue-on-error: true/);
  assert.ok(workflow.includes('BRIGHTDESK_SOURCE_COMMIT: ${{ github.event.pull_request.head.sha || github.sha }}'));
});


test('screenshot evidence opens and captures actual hidden Suite product windows', () => {
  const main = fs.readFileSync(path.join(root, 'src', 'main.js'), 'utf8');
  const capture = fs.readFileSync(path.join(root, 'src', 'screenshot-capture.js'), 'utf8');

  assert.ok(main.includes('openProductWindow: async applicationId => {'));
  assert.ok(main.includes('productWindowManager.open(applicationId)'));
  assert.ok(main.includes('show: screenshotCapture ? false : show'));
  assert.ok(main.includes('show: !screenshotCapture'));
  assert.equal((main.match(/useContentSize: screenshotCapture/g) || []).length, 2);
  assert.ok(main.includes('paintWhenInitiallyHidden: true'));
  assert.ok(!main.includes('offscreen:'));
  assert.ok(capture.includes('activeProductWindow = await openProductWindow(target.appId)'));
  assert.ok(capture.includes('captureWindow.webContents.capturePage(undefined, { stayHidden: true })'));
  assert.ok(capture.includes('waitForProductWorkspace'));
  assert.ok(capture.includes('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))'));
  assert.ok(capture.includes('assertScreenshotSize(size, target.productName)'));
  assert.ok(capture.includes('process.env.BRIGHTDESK_SOURCE_COMMIT || process.env.GITHUB_SHA'));
});
