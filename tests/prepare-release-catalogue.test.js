'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {
  PRODUCT_IDS,
  REQUIRED_ARTIFACTS,
  validateCatalogue
} = require('../src/release-catalogue');
const {
  buildReleaseCataloguePayload,
  writeUnsignedCataloguePayload
} = require('../scripts/prepare-release-catalogue');

const slugs = {
  suite: 'Office-Suite',
  pages: 'Pages',
  sheets: 'Sheets',
  slides: 'Decks',
  notes: 'Notes',
  database: 'Database',
  forms: 'Forms',
  lists: 'Lists',
  planner: 'Planner',
  todo: 'To-Do',
  loop: 'Workspace'
};

const minimumOsVersions = {
  windows: '10.0',
  macos: '13.0',
  linux: 'ubuntu-22.04'
};

function artifactFileName(productId, target, version) {
  const slug = slugs[productId];
  if (target.platform === 'windows') {
    return 'Brightdesk-' + slug + '-' + version + '-x64.exe';
  }
  if (target.platform === 'macos') {
    return 'Brightdesk-' + slug + '-' + version + '-universal.' + target.format;
  }
  const linuxFileArchitecture = target.format === 'AppImage' ? 'x86_64' : 'amd64';
  if (productId === 'suite' && target.format === 'AppImage') {
    return 'Brightdesk-' + slug + '-' + version + '-' + linuxFileArchitecture + '.AppImage';
  }
  return 'brightdesk-' + slug.toLowerCase() + '-' + version + '-' + linuxFileArchitecture + '.' + target.format;
}

function createFixture({ splitByPlatform = false } = {}) {
  const rootDir = fs.mkdtempSync(path.join(os.tmpdir(), 'brightdesk-release-catalogue-'));
  const version = '0.1.0';
  const releaseRoot = path.join(rootDir, 'release');
  const platformFolders = { windows: 'Windows', macos: 'macOS', linux: 'Linux' };
  fs.writeFileSync(path.join(rootDir, 'package.json'), JSON.stringify({ version }));
  fs.writeFileSync(path.join(rootDir, 'package-lock.json'), '{"lockfileVersion":3}\n');

  const files = new Map();
  for (const productId of PRODUCT_IDS) {
    for (const target of REQUIRED_ARTIFACTS) {
      const platformRoot = splitByPlatform
        ? path.join(releaseRoot, platformFolders[target.platform])
        : releaseRoot;
      const directory = productId === 'suite'
        ? platformRoot
        : path.join(platformRoot, 'apps', productId);
      fs.mkdirSync(directory, { recursive: true });

      const fileName = artifactFileName(productId, target, version);
      const bytes = Buffer.from('fixture:' + productId + ':' + target.platform + ':' + target.format);
      const filePath = path.join(directory, fileName);
      fs.writeFileSync(filePath, bytes);
      files.set(productId + ':' + target.platform + ':' + target.format, { filePath, bytes });
    }
  }

  return { rootDir, files, version };
}

function options(rootDir, overrides = {}) {
  return {
    rootDir,
    sourceCommit: 'a'.repeat(40),
    generatedAt: '2026-12-12T00:00:00.000Z',
    minimumOsVersions,
    ...overrides
  };
}

test('package scripts expose the unsigned catalogue preparation command', () => {
  const packageConfig = require('../package.json');
  assert.equal(packageConfig.scripts['release:catalogue:prepare'], 'node scripts/prepare-release-catalogue.js');
});

test('release catalogue builder creates a validated payload from all 66 built installers', () => {
  const fixture = createFixture();
  try {
    const payload = buildReleaseCataloguePayload(options(fixture.rootDir));
    const result = validateCatalogue(payload);
    assert.equal(result.productCount, 11);
    assert.equal(result.artifactCount, 66);
    assert.equal(payload.releases.length, 11);

    for (const release of payload.releases) {
      assert.equal(release.version, fixture.version);
      assert.equal(release.sourceCommit, 'a'.repeat(40));
      assert.equal(release.artifacts.length, 6);
      for (const artifact of release.artifacts) {
        const key = release.productId + ':' + artifact.platform + ':' + artifact.format;
        const fixtureFile = fixture.files.get(key);
        assert.equal(artifact.fileName, path.basename(fixtureFile.filePath));
        assert.equal(artifact.bytes, fixtureFile.bytes.length);
        assert.equal(artifact.sha256, crypto.createHash('sha256').update(fixtureFile.bytes).digest('hex'));
        assert.equal(
          artifact.downloadUrl,
          'https://github.com/conz20/Brightdesk-suite/releases/download/v' + fixture.version + '/' + encodeURIComponent(artifact.fileName)
        );
        assert.equal(artifact.minimumOsVersion, minimumOsVersions[artifact.platform]);
      }
    }
    assert.equal(Object.hasOwn(payload, 'signature'), false);
  } finally {
    fs.rmSync(fixture.rootDir, { recursive: true, force: true });
  }
});

test('release catalogue builder collects the 66 packages from three platform folders', () => {
  const fixture = createFixture({ splitByPlatform: true });
  try {
    const payload = buildReleaseCataloguePayload(options(fixture.rootDir));
    const result = validateCatalogue(payload);
    assert.equal(result.productCount, 11);
    assert.equal(result.artifactCount, 66);
    for (const release of payload.releases) {
      for (const artifact of release.artifacts) {
        const key = release.productId + ':' + artifact.platform + ':' + artifact.format;
        const fixtureFile = fixture.files.get(key);
        assert.equal(artifact.fileName, path.basename(fixtureFile.filePath));
        assert.equal(artifact.bytes, fixtureFile.bytes.length);
        assert.equal(artifact.sha256, crypto.createHash('sha256').update(fixtureFile.bytes).digest('hex'));
      }
    }
  } finally {
    fs.rmSync(fixture.rootDir, { recursive: true, force: true });
  }
});

test('builder rejects a partially collected set of platform folders', () => {
  const fixture = createFixture({ splitByPlatform: true });
  try {
    fs.rmSync(path.join(fixture.rootDir, 'release', 'macOS'), { recursive: true, force: true });
    assert.throws(
      () => buildReleaseCataloguePayload(options(fixture.rootDir)),
      /all three platform output folders/i
    );
  } finally {
    fs.rmSync(fixture.rootDir, { recursive: true, force: true });
  }
});

test('builder refuses a missing package instead of creating a partial catalogue', () => {
  const fixture = createFixture();
  try {
    fs.unlinkSync(fixture.files.get('notes:macos:dmg').filePath);
    assert.throws(
      () => buildReleaseCataloguePayload(options(fixture.rootDir)),
      /missing.*notes.*dmg|notes.*dmg.*missing/i
    );
  } finally {
    fs.rmSync(fixture.rootDir, { recursive: true, force: true });
  }
});

test('builder refuses duplicate matching packages for a product target', () => {
  const fixture = createFixture();
  try {
    const source = fixture.files.get('pages:windows:exe').filePath;
    fs.copyFileSync(source, path.join(path.dirname(source), 'Brightdesk-Pages-0.1.0-x64-copy.exe'));
    assert.throws(
      () => buildReleaseCataloguePayload(options(fixture.rootDir)),
      /duplicate.*pages.*exe|pages.*exe.*duplicate/i
    );
  } finally {
    fs.rmSync(fixture.rootDir, { recursive: true, force: true });
  }
});

test('builder refuses extra unsupported architecture variants', () => {
  const fixture = createFixture();
  try {
    const source = fixture.files.get('pages:windows:exe').filePath;
    fs.copyFileSync(source, path.join(path.dirname(source), 'Brightdesk-Pages-0.1.0-arm64.exe'));
    assert.throws(
      () => buildReleaseCataloguePayload(options(fixture.rootDir)),
      /duplicate.*pages.*exe|pages.*exe.*duplicate/i
    );
  } finally {
    fs.rmSync(fixture.rootDir, { recursive: true, force: true });
  }
});

test('builder requires a full source revision, lockfile and explicit minimum OS values', () => {
  const fixture = createFixture();
  try {
    assert.throws(
      () => buildReleaseCataloguePayload(options(fixture.rootDir, { sourceCommit: 'main' })),
      /full source revision/i
    );
    assert.throws(
      () => buildReleaseCataloguePayload(options(fixture.rootDir, {
        minimumOsVersions: { windows: '10.0', macos: '', linux: 'ubuntu-22.04' }
      })),
      /minimum.*operating[- ]system/i
    );

    fs.unlinkSync(path.join(fixture.rootDir, 'package-lock.json'));
    assert.throws(
      () => buildReleaseCataloguePayload(options(fixture.rootDir)),
      /package-lock\.json/i
    );
  } finally {
    fs.rmSync(fixture.rootDir, { recursive: true, force: true });
  }
});

test('builder refuses symlinked package files', t => {
  const fixture = createFixture();
  try {
    const source = fixture.files.get('pages:windows:exe').filePath;
    const link = path.join(path.dirname(source), 'Brightdesk-Pages-0.1.0-x64-copy.exe');
    try {
      fs.symlinkSync(source, link);
    } catch (error) {
      if (['EPERM', 'EACCES', 'ENOSYS'].includes(error.code)) {
        t.skip('This host does not permit creating symbolic links for the test.');
        return;
      }
      throw error;
    }
    assert.throws(
      () => buildReleaseCataloguePayload(options(fixture.rootDir)),
      /duplicate|symbolic link|regular file/i
    );
  } finally {
    fs.rmSync(fixture.rootDir, { recursive: true, force: true });
  }
});

test('unsigned payload writer validates and writes JSON without creating a signature', () => {
  const fixture = createFixture();
  try {
    const payload = buildReleaseCataloguePayload(options(fixture.rootDir));
    const outputPath = writeUnsignedCataloguePayload(payload, { rootDir: fixture.rootDir });
    const written = JSON.parse(fs.readFileSync(outputPath, 'utf8'));
    assert.deepEqual(written, payload);
    assert.equal(path.basename(outputPath), 'brightdesk-release-catalogue.payload.json');
    assert.equal(Object.hasOwn(written, 'signature'), false);
  } finally {
    fs.rmSync(fixture.rootDir, { recursive: true, force: true });
  }
});
