'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const vendorRoot = path.resolve(__dirname, '..', 'vendor', 'brightdesk-type-preview');
const nativeWorkflow = fs.readFileSync(path.resolve(__dirname, '..', '.github', 'workflows', 'native-system-font-discovery.yml'), 'utf8');
const macInstallerWorkflow = fs.readFileSync(path.resolve(__dirname, '..', '.github', 'workflows', 'verify-macos-installer.yml'), 'utf8');
const releaseBuildWorkflow = fs.readFileSync(path.resolve(__dirname, '..', '.github', 'workflows', 'build-release.yml'), 'utf8');
const packageConfig = JSON.parse(fs.readFileSync(path.resolve(__dirname, '..', 'package.json'), 'utf8'));
const appBuilderConfig = fs.readFileSync(path.resolve(__dirname, '..', 'electron-builder.app.config.js'), 'utf8');
const apiPromise = import('../vendor/brightdesk-type-preview/src/index.mjs');
const systemFontBuildScript = fs.readFileSync(path.resolve(__dirname, '..', 'scripts', 'build-system-font-discovery.js'), 'utf8');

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

  assert.match(provenance, /82cdccb37a01a6be6eb066b74aafd912aa346432/);

  const expectedBlobs = {
    'src/system-fonts.mjs': 'a6f8e7decbfa473fd4ec87f29a9061822a9efcf8',
    'src/native-system-fonts.mjs': '205f190045956e16c328813ee96565a89ca7f153',
    'src/font-catalogue.mjs': 'f0c6d7ac42e07df7ae20bc291cd1d82ddb1dcf88',
    'native/linux-font-discovery/Makefile': '26d61c9b55b62e385a068a4caab3679102a8e27e',
    'native/linux-font-discovery/README.md': '2e93e9ed234ec47f047af7da5daa77fe5e17dfa3',
    'native/linux-font-discovery/src/main.c': '92751bb36c406d2baa407c4f087a9e57a19c4ea8',
    'native/linux-font-discovery/test/collector.test.mjs': 'dea9b95300c9aed412b4cb83dccaa09db70eb082',
    'native/macos-font-discovery/Package.swift': 'b62c72b7ce42c5519d2a5fd4f53252ad1cd9535f',
    'native/macos-font-discovery/README.md': '20640200930243afa945cd976810577a39bc8b01',
    'native/macos-font-discovery/Sources/BrightdeskFontDiscovery/main.swift': 'fa5837cb43fe5bed669c0a7263d35b880893d46a',
    'native/macos-font-discovery/Sources/BrightdeskFontDiscoveryCore/FontDiscovery.swift': 'a868ebe4d0caf8f6afb36711940c8d4273080c7b',
    'native/macos-font-discovery/test/collector.test.mjs': '99c21665d30ad4d8799f815337ec2f7134701462',
    'native/windows-font-discovery/CMakeLists.txt': '4d2485e6d7f011c7621f11f789416eda68cf892e',
    'native/windows-font-discovery/README.md': '9dda6d793be5a2f028448b0ed7e2fd875705f85e',
    'native/windows-font-discovery/src/main.cpp': '056fc735b548edd046416b59eb74b8338d324e40',
    'native/windows-font-discovery/test/collector.test.mjs': '1e6d1304e6da1a3705a94164688032b85ae7ed2b'
  };
  for (const [relativePath, expectedSha] of Object.entries(expectedBlobs)) {
    const bytes = fs.readFileSync(path.join(vendorRoot, relativePath));
    const actualSha = crypto.createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
    assert.equal(actualSha, expectedSha, relativePath + ' must match its pinned upstream Git blob');
  }

  const vendoredPaths = fs.readdirSync(vendorRoot, { recursive: true }).join('\n');
  assert.doesNotMatch(vendoredPaths, /\.(?:ttf|otf|ttc|woff2?|eot)$/i);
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

test('the public Suite workflow builds and tests all three native collectors without publishing', () => {
  assert.ok(nativeWorkflow.includes('pull_request:'));
  assert.ok(nativeWorkflow.includes('push:'));
  assert.ok(nativeWorkflow.includes('workflow_dispatch:'));
  assert.ok(nativeWorkflow.includes('contents: read'));
  assert.ok(nativeWorkflow.includes('runs-on: ${{ matrix.os }}'));
  assert.ok(nativeWorkflow.includes('ubuntu-latest'));
  assert.ok(nativeWorkflow.includes('macos-latest'));
  assert.ok(nativeWorkflow.includes('windows-latest'));
  assert.ok(nativeWorkflow.includes('node-version: "26.14.0"'));
  assert.ok(nativeWorkflow.includes('node scripts/build-system-font-discovery.js'));
  assert.ok(nativeWorkflow.includes('native/linux-font-discovery/test/collector.test.mjs'));
  assert.ok(nativeWorkflow.includes('native/macos-font-discovery/test/collector.test.mjs'));
  assert.ok(nativeWorkflow.includes('native/windows-font-discovery/test/collector.test.mjs'));
  assert.doesNotMatch(nativeWorkflow, /npm publish|gh release create|git push/);
});

test('the native helper staging script builds platform collectors and a universal macOS executable', () => {
  assert.ok(systemFontBuildScript.includes('make'));
  assert.ok(systemFontBuildScript.includes("path.join(nativeRoot, 'linux-font-discovery')"));
  assert.ok(systemFontBuildScript.includes('cmake'));
  assert.ok(systemFontBuildScript.includes("path.join(nativeRoot, 'windows-font-discovery')"));
  assert.ok(systemFontBuildScript.includes('arm64-apple-macosx10.15'));
  assert.ok(systemFontBuildScript.includes('x86_64-apple-macosx10.15'));
  assert.ok(systemFontBuildScript.includes('xcrun'));
  assert.ok(systemFontBuildScript.includes('lipo'));
  assert.ok(systemFontBuildScript.includes("['lipo', universalPath, '-verify_arch', 'arm64', 'x86_64']"));
  assert.ok(systemFontBuildScript.includes('brightdesk-directwrite-discovery.exe'));
  assert.ok(systemFontBuildScript.includes('brightdesk-font-discovery'));
  assert.ok(systemFontBuildScript.includes('brightdesk-fontconfig-discovery'));
  assert.ok(systemFontBuildScript.includes("path.join(root, 'native', 'system-font-discovery')"));
});

test('Suite and standalone product installers package the JS contract and external native helpers', () => {
  const suiteFiles = packageConfig.build.files;
  assert.ok(suiteFiles.includes('vendor/brightdesk-type-preview/src/**/*'));
  assert.ok(packageConfig.build.extraResources.some(item =>
    item.from === 'native/system-font-discovery' &&
    item.to === 'native/system-font-discovery'
  ));
  assert.equal(
    packageConfig.scripts['native:build'],
    'node scripts/build-native.js && node scripts/build-system-font-discovery.js'
  );
  assert.deepEqual(packageConfig.build.deb.depends, ['default', 'libfontconfig1']);
  assert.match(appBuilderConfig, /vendor\/brightdesk-type-preview\/src\/\*\*\/\*/);
  assert.match(appBuilderConfig, /extraResources/);
  assert.match(appBuilderConfig, /from: 'native\/system-font-discovery'/);
  assert.match(appBuilderConfig, /to: 'native\/system-font-discovery'/);
  assert.match(appBuilderConfig, /deb: \{ depends: \['default', 'libfontconfig1'\] \}/);
});

test('the macOS installer workflow verifies the native helper inside the packaged universal app', () => {
  assert.ok(macInstallerWorkflow.includes('node scripts/verify-system-font-helper-packaging.js mac release 1'));
});

test('the full release matrix verifies the helper in the Suite and all ten standalone product app bundles', () => {
  assert.ok(releaseBuildWorkflow.includes('node scripts/verify-system-font-helper-packaging.js ${{ matrix.script }} release 11'));
  assert.ok(releaseBuildWorkflow.indexOf('Verify system-font helper in the Suite and all ten standalone app bundles') <
    releaseBuildWorkflow.indexOf('Require and test native Rust engine on this platform'));
});
