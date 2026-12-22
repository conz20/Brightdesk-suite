'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const productVersion = require('../package.json').version;

const installerRunnable = (() => {
  if (process.platform !== 'linux') return false;
  const probe = spawnSync('bash', ['-c', '[[ "${BASH_VERSINFO:-0}" -ge 4 ]]']);
  return probe.status === 0;
})();
const skipInstaller = installerRunnable
  ? false
  : `Linux installer is Debian/Ubuntu + bash 4 only (host platform: ${process.platform})`;

test('Brightdesk terms clearly preserve free MIT open-source use without activation codes', () => {
  const terms = fs.readFileSync(path.join(root, 'TERMS_AND_CONDITIONS.txt'), 'utf8');
  assert.match(terms, /free of charge/i);
  assert.match(terms, /MIT License/i);
  assert.match(terms, /No activation code, product key/i);
  assert.match(terms, /Nothing in these Terms excludes rights or remedies/i);
});

test('Linux installer stops when the user declines the agreement', { skip: skipInstaller }, () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'brightdesk-installer-no-'));
  try {
    const bin = path.join(temp, 'bin'); fs.mkdirSync(bin);
    fs.writeFileSync(path.join(bin, 'apt-get'), '#!/bin/sh\nexit 0\n');
    fs.chmodSync(path.join(bin, 'apt-get'), 0o755);

    const script = path.join(temp, 'install-linux.sh');
    fs.copyFileSync(path.join(root, 'installer', 'install-linux.sh'), script);
    fs.copyFileSync(path.join(root, 'TERMS_AND_CONDITIONS.txt'), path.join(temp, 'TERMS_AND_CONDITIONS.txt'));
    fs.writeFileSync(path.join(temp, `brightdesk-${productVersion}-x64.deb`), 'test package');

    const result = spawnSync('bash', [script], {
      input: 'no\n',
      encoding: 'utf8',
      env: { ...process.env, PATH: `${bin}:${process.env.PATH}` }
    });
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stdout, /has not been installed/i);
  } finally { fs.rmSync(temp, { recursive: true, force: true }); }
});

test('Linux installer continues only after an explicit Yes response', { skip: skipInstaller }, () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'brightdesk-installer-yes-'));
  try {
    const bin = path.join(temp, 'bin'); fs.mkdirSync(bin);
    fs.writeFileSync(path.join(bin, 'apt-get'), '#!/bin/sh\nexit 0\n');
    fs.chmodSync(path.join(bin, 'apt-get'), 0o755);

    const script = path.join(temp, 'install-linux.sh');
    fs.copyFileSync(path.join(root, 'installer', 'install-linux.sh'), script);
    fs.copyFileSync(path.join(root, 'TERMS_AND_CONDITIONS.txt'), path.join(temp, 'TERMS_AND_CONDITIONS.txt'));
    fs.writeFileSync(path.join(temp, `brightdesk-${productVersion}-x64.deb`), 'test package');

    const log = path.join(temp, 'sudo-args.txt');
    fs.writeFileSync(path.join(bin, 'sudo'), `#!/bin/sh\nprintf '%s\n' "$@" > '${log}'\n`);
    fs.chmodSync(path.join(bin, 'sudo'), 0o755);

    const result = spawnSync('bash', [script], {
      input: 'yes\n',
      encoding: 'utf8',
      env: { ...process.env, PATH: `${bin}:${process.env.PATH}` }
    });
    assert.equal(result.status, 0, result.stderr);
    const args = fs.readFileSync(log, 'utf8');
    assert.match(args, /apt-get/);
    assert.match(args, /install/);
    assert.match(args, /brightdesk-0\.1\.0-x64\.deb/);
    assert.match(result.stdout, /installation completed/i);
  } finally { fs.rmSync(temp, { recursive: true, force: true }); }
});


test('Linux installer reports a bounded package-install failure code', { skip: skipInstaller }, () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'brightdesk-installer-fail-'));
  try {
    const bin = path.join(temp, 'bin'); fs.mkdirSync(bin);
    fs.writeFileSync(path.join(bin, 'apt-get'), '#!/bin/sh\nexit 100\n');
    fs.chmodSync(path.join(bin, 'apt-get'), 0o755);

    const script = path.join(temp, 'install-linux.sh');
    fs.copyFileSync(path.join(root, 'installer', 'install-linux.sh'), script);
    fs.copyFileSync(path.join(root, 'TERMS_AND_CONDITIONS.txt'), path.join(temp, 'TERMS_AND_CONDITIONS.txt'));
    fs.writeFileSync(path.join(temp, `brightdesk-${productVersion}-x64.deb`), 'test package');
    fs.writeFileSync(path.join(bin, 'sudo'), '#!/bin/sh\n"$@"\n');
    fs.chmodSync(path.join(bin, 'sudo'), 0o755);

    const result = spawnSync('bash', [script], {
      input: 'yes\n',
      encoding: 'utf8',
      env: { ...process.env, PATH: `${bin}:${process.env.PATH}` }
    });
    assert.equal(result.status, 100);
    assert.match(result.stderr, /Linux package installation failed with exit code 100/);
  } finally { fs.rmSync(temp, { recursive: true, force: true }); }
});


test('Linux installer accepts the prefixed terms filename used by release preparation', { skip: skipInstaller }, () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'brightdesk-installer-release-terms-'));
  try {
    fs.copyFileSync(path.join(root, 'installer', 'install-linux.sh'), path.join(temp, 'install-linux.sh'));
    fs.copyFileSync(path.join(root, 'TERMS_AND_CONDITIONS.txt'), path.join(temp, 'Brightdesk-Linux-TERMS_AND_CONDITIONS.txt'));
    fs.writeFileSync(path.join(temp, `brightdesk-${productVersion}-x64.deb`), 'test package');

    const result = spawnSync('bash', [path.join(temp, 'install-linux.sh')], {
      input: 'no\n',
      encoding: 'utf8',
      env: process.env
    });

    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stdout, /TERMS AND CONDITIONS/);
    assert.match(result.stdout, /You did not agree/i);
    assert.doesNotMatch(result.stderr, /terms file is missing/i);
  } finally { fs.rmSync(temp, { recursive: true, force: true }); }
});

test('Windows NSIS, macOS DMG and macOS PKG all display the Terms during installation', () => {
  const manifest = require('../package.json');
  assert.equal(manifest.build?.nsis?.license, 'TERMS_AND_CONDITIONS.txt');
  assert.equal(manifest.build?.dmg?.license, 'TERMS_AND_CONDITIONS.txt');
  assert.equal(manifest.build?.pkg?.license, 'TERMS_AND_CONDITIONS.txt');
});

test('the macOS DMG presents explicit Accept and Decline choices', () => {
  const labels = JSON.parse(fs.readFileSync(path.join(root, 'build', 'licenseButtons_en.json'), 'utf8'));
  assert.equal(labels.agree, 'Accept');
  assert.equal(labels.disagree, 'Decline');
  assert.equal(labels.message, 'Please read the Brightdesk Terms and Conditions before continuing.');
});

test('the first-launch fallback allows a direct Accept click without an extra checkbox', () => {
  const html = fs.readFileSync(path.join(root, 'src', 'terms.html'), 'utf8');
  const script = fs.readFileSync(path.join(root, 'src', 'terms.js'), 'utf8');
  assert.doesNotMatch(html, /id="agree"/);
  assert.match(html, /id="accept"/);
  assert.doesNotMatch(html, /id="accept"[^>]*disabled/);
  assert.doesNotMatch(script, /agree\.checked/);
  assert.match(script, /brightdeskTerms\.accept\(\)/);
});
function runLinuxInstaller({
  answer,
  aptStatus = 0,
  termsName = "TERMS_AND_CONDITIONS.txt",
}) {
  const { productName } = require("../package.json").build;
  const temp = fs.mkdtempSync(
    path.join(os.tmpdir(), "brightdesk-installer-record-"),
  );
  const bin = path.join(temp, "bin");
  const home = path.join(temp, "home");
  fs.mkdirSync(bin);
  fs.mkdirSync(home);
  for (const [name, status] of [
    ["apt-get", 0],
    ["sudo", aptStatus],
  ]) {
    fs.writeFileSync(path.join(bin, name), `#!/bin/sh\nexit ${status}\n`, {
      mode: 0o755,
    });
  }
  fs.copyFileSync(
    path.join(root, "installer", "install-linux.sh"),
    path.join(temp, "install-linux.sh"),
  );
  fs.copyFileSync(
    path.join(root, "TERMS_AND_CONDITIONS.txt"),
    path.join(temp, termsName),
  );
  fs.writeFileSync(
    path.join(
      temp,
      `${productName.toLowerCase().replaceAll(" ", "-")}-0.1.0-amd64.deb`,
    ),
    "test package",
  );
  const env = {
    ...process.env,
    HOME: home,
    PATH: `${bin}:${process.env.PATH}`,
  };
  delete env.XDG_CONFIG_HOME;
  delete env.SUDO_USER;
  const result = spawnSync("bash", [path.join(temp, "install-linux.sh")], {
    input: `${answer}\n`,
    encoding: "utf8",
    env,
  });
  const file = path.join(home, ".config", "brightdesk-suite", "terms-acceptance.json");
  const saved = fs.existsSync(file);
  const outcome = {
    result,
    record: saved ? JSON.parse(fs.readFileSync(file, "utf8")) : null,
    mode: saved ? fs.statSync(file).mode & 0o777 : null,
  };
  fs.rmSync(temp, { recursive: true, force: true });
  return outcome;
}

test(
  "agreeing in the Linux installer saves the record the product checks, so it does not ask again",
  { skip: skipInstaller },
  () => {
    const { result, record, mode } = runLinuxInstaller({ answer: "yes" });
    assert.equal(result.status, 0, result.stderr);
    const terms = fs.readFileSync(
      path.join(root, "TERMS_AND_CONDITIONS.txt"),
      "utf8",
    );
    assert.equal(record?.accepted, true);
    assert.equal(
      record.termsSha256,
      require("node:crypto").createHash("sha256").update(terms).digest("hex"),
    );
    assert.ok(!Number.isNaN(Date.parse(record.acceptedAt)));
    assert.equal(mode, 0o600);
  },
);

test(
  "the Linux installer saves no agreement when the user declines or the installation fails",
  { skip: skipInstaller },
  () => {
    assert.equal(runLinuxInstaller({ answer: "no" }).record, null);
    const failed = runLinuxInstaller({ answer: "yes", aptStatus: 100 });
    assert.equal(failed.result.status, 100);
    assert.equal(failed.record, null);
  },
);

test(
  "the Linux installer finds the terms under the name used in the downloads",
  { skip: skipInstaller },
  () => {
    const { result, record } = runLinuxInstaller({
      answer: "yes",
      termsName: "Brightdesk-Linux-TERMS_AND_CONDITIONS.txt",
    });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(record?.accepted, true);
  },
);
