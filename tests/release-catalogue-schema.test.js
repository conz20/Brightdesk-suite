'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { PRODUCT_IDS } = require('../src/release-catalogue');

const schema = JSON.parse(fs.readFileSync(
  path.join(__dirname, '../schemas/brightdesk-release-catalogue.schema.json'),
  'utf8'
));

test('release catalogue schema supports payloads and signed envelopes without remote references', () => {
  assert.equal(schema.$schema, 'https://json-schema.org/draft/2020-12/schema');
  assert.deepEqual(
    schema.oneOf.map(item => item.$ref).sort(),
    ['#/$defs/cataloguePayload', '#/$defs/signedEnvelope'].sort()
  );
  assert.deepEqual(Object.keys(schema.$defs).sort(), [
    'cataloguePayload', 'productRelease', 'releaseArtifact', 'signedEnvelope'
  ]);
  for (const definition of Object.values(schema.$defs)) {
    assert.equal(definition.additionalProperties, false);
  }
  assert.equal(schema.$defs.signedEnvelope.properties.payload.$ref, '#/$defs/cataloguePayload');
  assert.match(schema.$defs.signedEnvelope.properties.signature.pattern, /86/);
});

test('payload schema fixes the Brightdesk stable 11-product release contract', () => {
  const payload = schema.$defs.cataloguePayload;
  assert.deepEqual(payload.required, ['schemaVersion', 'generatedAt', 'channel', 'releases']);
  assert.equal(payload.properties.schemaVersion.const, 1);
  assert.equal(payload.properties.channel.const, 'stable');
  assert.equal(payload.properties.releases.minItems, 11);
  assert.equal(payload.properties.releases.maxItems, 11);
  assert.equal(payload.properties.releases.items.$ref, '#/$defs/productRelease');

  const release = schema.$defs.productRelease;
  assert.deepEqual(release.properties.productId.enum, PRODUCT_IDS);
  assert.deepEqual(release.required, [
    'productId', 'version', 'sourceCommit', 'dependencyLockSha256', 'artifacts'
  ]);
  assert.equal(release.properties.artifacts.minItems, 6);
  assert.equal(release.properties.artifacts.maxItems, 6);
  assert.equal(release.properties.artifacts.items.$ref, '#/$defs/releaseArtifact');
});

test('artifact schema describes only the approved Windows, macOS and Linux package targets', () => {
  const artifact = schema.$defs.releaseArtifact;
  assert.deepEqual(artifact.properties.platform.enum, ['windows', 'macos', 'linux']);
  assert.deepEqual(artifact.properties.architecture.enum, ['x64', 'universal']);
  assert.deepEqual(artifact.properties.format.enum, ['exe', 'dmg', 'pkg', 'zip', 'AppImage', 'deb']);
  assert.equal(artifact.properties.bytes.minimum, 1);
  assert.match(artifact.properties.sha256.pattern, /64/);
  assert.equal(artifact.allOf.length, 3);
  assert.equal(
    artifact.allOf.find(rule => rule.if.properties.platform.const === 'windows').then.properties.format.const,
    'exe'
  );
  assert.deepEqual(
    artifact.allOf.find(rule => rule.if.properties.platform.const === 'macos').then.properties.format.enum,
    ['dmg', 'pkg', 'zip']
  );
  assert.deepEqual(
    artifact.allOf.find(rule => rule.if.properties.platform.const === 'linux').then.properties.format.enum,
    ['AppImage', 'deb']
  );
});


test('the release acceptance checklist covers all product formats and installation lifecycle gates', () => {
  const checklist = fs.readFileSync(
    path.join(__dirname, '../docs/PLATFORM_RELEASE_ACCEPTANCE.md'),
    'utf8'
  );
  for (const required of [
    'Package inventory: all 66 files',
    'Brightdesk Office Suite',
    'Windows x64 EXE',
    'macOS universal DMG',
    'macOS universal PKG',
    'macOS universal ZIP',
    'Linux x64 AppImage',
    'Linux x64 DEB',
    'Installation checks',
    'Upgrade, cancellation and recovery checks',
    'customer-data preservation',
    'Release decision'
  ]) {
    assert.ok(checklist.includes(required), 'release acceptance checklist is missing: ' + required);
  }
  assert.match(checklist, /A GitHub Actions build passing does not replace a real installation and upgrade test/);
});
