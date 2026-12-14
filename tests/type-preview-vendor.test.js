'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const vendorRoot = path.resolve(__dirname, '..', 'vendor', 'brightdesk-type-preview');
const apiPromise = import('../vendor/brightdesk-type-preview/src/index.mjs');

const aptosFamilies = [
  {
    familyName: 'Aptos',
    faces: [{
      faceName: 'Aptos',
      postScriptName: 'Aptos',
      style: 'normal',
      weight: 400,
      italic: false,
      oblique: false,
      axes: []
    }]
  },
  {
    familyName: 'Aptos Display',
    faces: [{
      faceName: 'Aptos Display',
      postScriptName: 'AptosDisplay',
      style: 'normal',
      weight: 400,
      italic: false,
      oblique: false,
      axes: []
    }]
  },
  {
    familyName: 'Aptos Mono',
    faces: [{
      faceName: 'Aptos Mono',
      postScriptName: 'AptosMono',
      style: 'normal',
      weight: 400,
      italic: false,
      oblique: false,
      axes: []
    }]
  },
  {
    familyName: 'Aptos Narrow',
    faces: [{
      faceName: 'Aptos Narrow',
      postScriptName: 'AptosNarrow',
      style: 'normal',
      weight: 400,
      italic: false,
      oblique: false,
      axes: []
    }]
  },
  {
    familyName: 'Aptos Serif',
    faces: [{
      faceName: 'Aptos Serif',
      postScriptName: 'AptosSerif',
      style: 'normal',
      weight: 400,
      italic: false,
      oblique: false,
      axes: []
    }]
  }
];

function windowsCollection(families = aptosFamilies) {
  return {
    platform: 'windows',
    provider: 'windows-directwrite',
    families
  };
}

test('vendored package records the exact upstream commit and contains no font binaries', () => {
  const provenance = fs.readFileSync(path.join(vendorRoot, 'VENDOR.md'), 'utf8');
  const packageJson = JSON.parse(fs.readFileSync(path.join(vendorRoot, 'package.json'), 'utf8'));
  assert.match(provenance, /911557657bdfc10f034877851a0f90c1bab1c6e2/);
  assert.equal(packageJson.private, true);
  assert.equal(packageJson.type, 'module');
  assert.equal(fs.existsSync(path.join(vendorRoot, 'assets', 'fonts')), false);

  const expectedBlobs = {
    'src/system-fonts.mjs': 'a6f8e7decbfa473fd4ec87f29a9061822a9efcf8',
    'src/native-system-fonts.mjs': '205f190045956e16c328813ee96565a89ca7f153',
    'src/font-catalogue.mjs': 'f0c6d7ac42e07df7ae20bc291cd1d82ddb1dcf88'
  };
  for (const [relativePath, expectedSha] of Object.entries(expectedBlobs)) {
    const bytes = fs.readFileSync(path.join(vendorRoot, relativePath));
    const actualSha = crypto.createHash('sha1').update('blob ' + bytes.length + '\\0').update(bytes).digest('hex');
    assert.equal(actualSha, expectedSha, relativePath + ' must match its pinned upstream Git blob');
  }
});

test('exports only the system-font and font-catalogue APIs required by the Suite', async () => {
  const api = await apiPromise;
  for (const name of [
    'discoverSystemFonts',
    'findSystemFontFamilies',
    'normalizeSystemFontCollection',
    'createMacOSCoreTextAdapter',
    'createLinuxFontconfigAdapter',
    'createWindowsDirectWriteAdapter',
    'parseMacOSCoreTextOutput',
    'parseLinuxFontconfigOutput',
    'parseWindowsDirectWriteOutput',
    'createFontCatalogueCollection'
  ]) {
    assert.equal(typeof api[name], 'function', name);
  }
  assert.equal('createPreviewModel' in api, false);
});

test('retains all five exact Aptos family names only when supplied by the local OS collection', async () => {
  const { normalizeSystemFontCollection, findSystemFontFamilies } = await apiPromise;
  const collection = normalizeSystemFontCollection(windowsCollection());
  assert.deepEqual(
    collection.families.map(family => family.familyName),
    ['Aptos', 'Aptos Display', 'Aptos Mono', 'Aptos Narrow', 'Aptos Serif']
  );
  for (const family of collection.families) {
    const encoded = JSON.stringify(family);
    assert.equal(encoded.includes('assets/fonts'), false);
    assert.equal(encoded.includes('sha256'), false);
    assert.equal(encoded.includes('https://'), false);
  }
  assert.equal(findSystemFontFamilies(collection, 'aptos').length, 1);
  assert.equal(findSystemFontFamilies(collection, 'Aptos Display')[0].familyName, 'Aptos Display');
});

test('never manufactures an Aptos family when the operating system reports none', async () => {
  const { normalizeSystemFontCollection, findSystemFontFamilies } = await apiPromise;
  const collection = normalizeSystemFontCollection(windowsCollection([]));
  assert.deepEqual(collection.families, []);
  assert.deepEqual(findSystemFontFamilies(collection, 'Aptos'), []);
});

test('discovers OS font records through the fixed local adapter contract', async () => {
  const { discoverSystemFonts } = await apiPromise;
  const collection = await discoverSystemFonts({
    platform: 'windows',
    provider: 'windows-directwrite',
    async enumerate() {
      return { families: [aptosFamilies[0]] };
    }
  });
  assert.equal(collection.source, 'system');
  assert.deepEqual(collection.families.map(family => family.familyName), ['Aptos']);
});

test('rejects a platform/provider mismatch and unapproved metadata fields', async () => {
  const { normalizeSystemFontCollection } = await apiPromise;
  assert.throws(() => normalizeSystemFontCollection({
    ...windowsCollection([]),
    provider: 'macos-coretext'
  }), /provider must match platform/i);
  assert.throws(() => normalizeSystemFontCollection({
    ...windowsCollection([]),
    fontDirectory: '/some/path'
  }), /unsupported system collection field/i);
  assert.throws(() => normalizeSystemFontCollection({
    ...windowsCollection([{
      ...aptosFamilies[0],
      filePath: 'C:\\Windows\\Fonts\\aptos.ttf'
    }])
  }), /unsupported family field/i);
});

test('combines OS fonts without adding paths, checksums or online asset references', async () => {
  const { createFontCatalogueCollection, normalizeSystemFontCollection } = await apiPromise;
  const systemFonts = normalizeSystemFontCollection(windowsCollection([aptosFamilies[0]]));
  const combined = createFontCatalogueCollection({
    catalogue: { schemaVersion: 1, fonts: [] },
    details: { schemaVersion: 1, families: [] },
    installedPackageIds: [],
    systemFonts
  });
  assert.equal(combined.source, 'combined');
  assert.deepEqual(combined.families.map(family => family.familyName), ['Aptos']);
  assert.equal(JSON.stringify(combined).includes('assets/fonts'), false);
  assert.equal(JSON.stringify(combined).includes('sha256'), false);
  assert.equal(JSON.stringify(combined).includes('https://'), false);
});

test('native helper parsers reject any URL or local file-path leakage', async () => {
  const { parseWindowsDirectWriteOutput } = await apiPromise;
  const payload = {
    source: 'system',
    ...windowsCollection([aptosFamilies[0]])
  };
  const valid = parseWindowsDirectWriteOutput(JSON.stringify(payload));
  assert.deepEqual(valid.families.map(family => family.familyName), ['Aptos']);
  assert.throws(() => parseWindowsDirectWriteOutput(JSON.stringify({
    ...payload,
    downloadUrl: 'https://example.invalid/font.ttf'
  })), /unsupported or missing fields/i);
  assert.throws(() => parseWindowsDirectWriteOutput(JSON.stringify({
    source: 'system',
    platform: 'windows',
    provider: 'windows-directwrite',
    families: [{
      ...aptosFamilies[0],
      filePath: 'C:\\Windows\\Fonts\\aptos.ttf'
    }]
  })), /unsupported family field/i);
});

test('helper adapters require absolute executable paths contained by trusted resources', async () => {
  const { createWindowsDirectWriteAdapter } = await apiPromise;
  assert.throws(() => createWindowsDirectWriteAdapter({
    executablePath: 'relative/helper.exe',
    trustedResourceRoot: '/opt/brightdesk/resources'
  }), /absolute/i);
  assert.throws(() => createWindowsDirectWriteAdapter({
    executablePath: '/tmp/helper.exe',
    trustedResourceRoot: '/opt/brightdesk/resources'
  }), /inside.*trusted/i);
  const adapter = createWindowsDirectWriteAdapter({
    executablePath: '/opt/brightdesk/resources/native/brightdesk-directwrite-discovery.exe',
    trustedResourceRoot: '/opt/brightdesk/resources'
  });
  assert.equal(adapter.platform, 'windows');
  assert.equal(adapter.provider, 'windows-directwrite');
});
