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
});


test('screenshot evidence opens and captures actual hidden Suite product windows', () => {
  const main = fs.readFileSync(path.join(root, 'src', 'main.js'), 'utf8');
  const capture = fs.readFileSync(path.join(root, 'src', 'screenshot-capture.js'), 'utf8');

  assert.match(main, /openProductWindow: async applicationId => \\{[\\s\\S]*?productWindowManager\\.open\\(applicationId\\)/);
  assert.match(main, /offscreen: screenshotCapture \\? \\{ deviceScaleFactor: 1 \\} : false/);
  assert.match(capture, /activeProductWindow = await openProductWindow\\(target\\.appId\\)/);
  assert.match(capture, /captureWindow\\.webContents\\.capturePage\\(undefined, \\{ stayHidden: true \\}\\)/);
  assert.match(capture, /waitForProductWorkspace/);
  assert.match(capture, /assertScreenshotSize\\(size, target\\.productName\\)/);
});
