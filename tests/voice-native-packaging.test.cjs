'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const {
  EXPECTED_ONEDNN_REVISION,
  EXPECTED_RUNTIME_REVISION,
  verifyNativeVoiceRuntime
} = require('../scripts/verify-native-voice-runtime');

function fixture(platform = 'linux', extraFiles = []) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'brightdesk-suite-voice-'));
  const executable = platform === 'win32'
    ? 'brightdesk-voice-native-host.exe'
    : 'brightdesk-voice-native-host';
  const library = platform === 'win32'
    ? 'dnnl.dll'
    : platform === 'darwin'
      ? 'libdnnl.3.dylib'
      : 'libdnnl.so.3';
  const files = [
    [executable, 'native host'],
    [library, 'oneDNN runtime'],
    ['LICENSE-ONEDNN.txt', 'Apache License 2.0'],
    ['THIRD-PARTY-PROGRAMS-ONEDNN.txt', 'oneDNN third-party notices'],
    ...extraFiles
  ].map(([name, content]) => {
    fs.writeFileSync(path.join(directory, name), content);
    return { name, sha256: crypto.createHash('sha256').update(content).digest('hex') };
  });
  fs.writeFileSync(path.join(directory, 'voice-runtime-manifest.json'), JSON.stringify({
    version: 1,
    runtimeRevision: EXPECTED_RUNTIME_REVISION,
    oneDNNRevision: EXPECTED_ONEDNN_REVISION,
    platform,
    files
  }));
  return directory;
}

test('verifies complete Windows, macOS and Linux runtime bundles', () => {
  for (const platform of ['win32', 'darwin', 'linux']) {
    const directory = fixture(platform);
    try {
      const result = verifyNativeVoiceRuntime({ directory, platform });
      assert.equal(result.fileCount, 4);
      assert.equal(result.oneDNNRevision, EXPECTED_ONEDNN_REVISION);
    } finally {
      fs.rmSync(directory, { recursive: true, force: true });
    }
  }
});

test('rejects tampered oneDNN runtime libraries', () => {
  const directory = fixture();
  try {
    fs.appendFileSync(path.join(directory, 'libdnnl.so.3'), 'tampered');
    assert.throws(() => verifyNativeVoiceRuntime({ directory, platform: 'linux' }), /SHA-256/);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test('rejects voice model weights inside suite installer resources', () => {
  const directory = fixture('linux', [['voice.vfrm', 'weights']]);
  try {
    assert.throws(() => verifyNativeVoiceRuntime({ directory, platform: 'linux' }), /Model weights must not be bundled/);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test('rejects an unexpected upstream runtime revision', () => {
  const directory = fixture();
  try {
    const manifestPath = path.join(directory, 'voice-runtime-manifest.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    manifest.runtimeRevision = '0'.repeat(40);
    fs.writeFileSync(manifestPath, JSON.stringify(manifest));
    assert.throws(() => verifyNativeVoiceRuntime({ directory, platform: 'linux' }), /does not match the pinned build/);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});
