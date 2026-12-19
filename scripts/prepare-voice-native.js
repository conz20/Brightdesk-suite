'use strict';

const path = require('node:path');
const voiceEntry = require.resolve('@brightdesk/voice');
const voicePackageRoot = path.resolve(path.dirname(voiceEntry), '..', '..');
const { prepareNativeHost } = require(path.join(voicePackageRoot, 'scripts', 'prepare-native-host.cjs'));
const { verifyNativeVoiceRuntime } = require('./verify-native-voice-runtime');

async function prepareVoiceNative() {
  const directory = path.resolve(__dirname, '..', 'release', 'voice-native-host');
  const result = await prepareNativeHost({ destinationDirectory: directory });
  const verified = verifyNativeVoiceRuntime({ directory, platform: process.platform });
  return { ...result, verified };
}

if (require.main === module) {
  prepareVoiceNative().then(result => {
    process.stdout.write(
      'Prepared and verified Brightdesk Voice ' + result.verified.fileCount +
      '-file native runtime for ' + result.verified.platform + '.\n'
    );
  }).catch(error => {
    process.stderr.write(String(error.stack || error) + '\n');
    process.exitCode = 1;
  });
}

module.exports = { prepareVoiceNative };
