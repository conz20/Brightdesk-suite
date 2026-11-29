'use strict';

const test = require('node:test');
const { execFileSync } = require('node:child_process');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('Dependabot checks npm, Cargo and GitHub Actions weekly', () => {
  const workflow = read('.github/dependabot.yml');
  assert.match(workflow, /package-ecosystem: npm/);
  assert.match(workflow, /package-ecosystem: cargo/);
  assert.match(workflow, /package-ecosystem: github-actions/);
  assert.equal((workflow.match(/interval: weekly/g) || []).length, 3);
});

test('one consolidated quality gate uses GitHub-hosted macOS and verifies the committed dependency lock', () => {
  const workflow = read('.github/workflows/quality.yml');
  assert.match(workflow, /pull_request:\s*\n\s*branches: \[main\]/);
  assert.match(workflow, /cron:/);
  assert.match(workflow, /runs-on: macos-latest/);
  assert.match(workflow, /node-version: 24\.22\.3/);
  for (const command of [
    'npm run check:node',
    'npm run lock:verify',
    'npm ci --no-audit --no-fund',
    'npm run verify:licenses',
    'npm test',
    'npm run release:preflight',
    'npm audit --audit-level=high'
  ]) assert.ok(workflow.includes(command), `quality gate includes ${command}`);
  assert.ok(workflow.indexOf('npm run lock:verify') < workflow.indexOf('npm ci --no-audit --no-fund'));
  assert.doesNotMatch(workflow, /npm run lock:prepare/);
  for (const obsolete of ['integration-ci.yml', 'lists-ci.yml', 'security-audit.yml', 'todo-ci.yml']) {
    assert.equal(fs.existsSync(path.join(root, '.github', 'workflows', obsolete)), false, `${obsolete} must not duplicate the consolidated gate`);
  }
});

test('release workflow prepares all eleven projects for three native platform builds', () => {
  const workflow = read('.github/workflows/build-release.yml');
  const matrix = read('src/release/build-matrix.js');
  const manifest = read('src/product-release-manifest.js');
  const packageJson = JSON.parse(read('package.json'));
  assert.match(workflow, /matrix:\s*\n\s*include:\s*\x24\{\{ fromJSON\(needs\.resolve-sources\.outputs\.builds\) \}\}/);
  assert.match(workflow, /runs-on: \x24\{\{ matrix\.runner \}\}/);
  assert.match(matrix, /'windows-latest'/);
  assert.match(matrix, /'macos-latest'/);
  assert.match(matrix, /'ubuntu-latest'/);
  assert.match(matrix, /createReleaseBuildMatrices/);
  assert.match(matrix, /dist:product:/);
  assert.match(matrix, /dist:desktop:/);
  assert.match(manifest, /Brightdesk-To-Do/);
  assert.match(manifest, /Brightdesk-Workspace/);
  assert.equal(Object.keys(require('../src/product-release-manifest').PRODUCT_REPOSITORIES).length, 10);
  for (const platform of ['win', 'mac', 'linux']) {
    assert.equal(typeof packageJson.scripts['dist:' + platform], 'string');
    assert.equal(typeof packageJson.scripts['release:verify:' + platform], 'string');
  }
});

test('installer pipeline does not require code-signing or notarisation secrets', () => {
  const workflow = read('.github/workflows/build-release.yml');
  assert.doesNotMatch(workflow, /CSC_LINK|CSC_KEY_PASSWORD|CSC_INSTALLER_LINK|APPLE_ID|APPLE_APP_SPECIFIC_PASSWORD|APPLE_TEAM_ID|WIN_CSC_LINK|MAC_INSTALLER_CSC_LINK/);
  assert.match(workflow, /BRIGHTDESK_APP_ID/);
  assert.match(workflow, /BRIGHTDESK_APP_PRIVATE_KEY/);
  assert.match(workflow, /permission-contents: read/);
  assert.doesNotMatch(workflow, /permission-contents: write/);
});

test('release publication is manual, owner-approved, disabled by default and main-only', () => {
  const workflow = read('.github/workflows/build-release.yml');
  assert.match(workflow, /build_installers:[\s\S]*?default: false/);
  assert.match(workflow, /publish_release:[\s\S]*?default: false/);
  assert.match(workflow, /inputs\.build_installers == true/);
  assert.match(workflow, /inputs\.publish_release == true/);
  assert.match(workflow, /github\.ref == 'refs\/heads\/main'/);
  assert.match(workflow, /github\.actor == 'conz20'/);
  assert.match(workflow, /releases\/tags/);
  assert.match(workflow, /git\/ref\/tags/);
  assert.match(workflow, /softprops\/action-gh-release/);
  assert.doesNotMatch(workflow, /^\s+push:/m);
});

test('Linux release jobs have no platform signing credential path', () => {
  const workflow = read('.github/workflows/build-release.yml');
  const matrix = read('src/release/build-matrix.js');
  assert.ok(matrix.includes("runner: platform === 'win' ? 'windows-latest' : platform === 'mac' ? 'macos-latest' : 'ubuntu-latest'"));
  assert.doesNotMatch(workflow, /CSC_LINK|CSC_KEY_PASSWORD|APPLE_APP_SPECIFIC_PASSWORD|WIN_CSC_LINK|MAC_INSTALLER_CSC_LINK/);
  assert.match(workflow, /runs-on: \x24\{\{ matrix\.runner \}\}/);
});

test('platform artifacts are isolated and the final release carries manifest and checksum metadata', () => {
  const workflow = read('.github/workflows/build-release.yml');
  const collector = read('scripts/create-release-manifest.js');
  const verifier = read('scripts/verify-public-release.js');
  const manifestSchema = read('src/product-release-manifest.js');
  assert.match(workflow, /name: \x24\{\{ matrix\.artifactName \}\}/);
  assert.match(workflow, /retention-days: 14/);
  assert.match(workflow, /Download all 33 platform build artifacts/);
  assert.match(workflow, /merge-multiple: false/);
  assert.match(workflow, /retention-days: 30/);
  assert.ok(workflow.includes('brightdesk-release-manifest.json'));
  assert.ok(workflow.includes('SHA256SUMS.txt'));
  assert.match(collector, /exactly 33 unique build entries/);
  assert.match(manifestSchema, /exactly 66 packages/);
  assert.match(collector, /sourceCommit/);
  assert.match(collector, /sha256/);
  assert.match(verifier, /verifyChecksumSidecar/);
  assert.match(verifier, /verifyPublicDownloads/);
});

test('Node.js runtime is pinned consistently to the current 24 LTS patch', () => {
  const manifest = JSON.parse(read('package.json'));
  assert.equal(manifest.engines.node, '24.22.3');
  assert.equal(read('.nvmrc').trim(), '24.22.3');
  assert.equal(read('.node-version').trim(), '24.22.3');
  assert.match(read('.devcontainer/Dockerfile'), /^FROM node:24\.22\.3-bookworm/m);
  assert.match(read('.github/workflows/build-release.yml'), /node-version: 24\.22\.3/);
  assert.match(read('.github/workflows/quality.yml'), /node-version: 24\.22\.3/);
});

test('individual app installer builds explicitly disable implicit publishing', () => {
  const builder = read('scripts/build-app.js');
  assert.match(builder, /'--publish', 'never'/);
});

test('all customer installer build commands explicitly disable implicit publishing', () => {
  const manifest = JSON.parse(read('package.json'));
  for (const name of ['dist', 'dist:win', 'dist:mac', 'dist:linux', 'release']) {
    assert.match(manifest.scripts[name], /--publish never$/, `${name} must build locally without publishing`);
  }
});

test('local release verification runs tests and builds only for the current native platform', () => {
  const manifest = JSON.parse(read('package.json'));
  assert.equal(manifest.scripts['verify:local-release'], 'node scripts/verify-local-release.js');
  const script = read('scripts/verify-local-release.js');
  for (const step of ['check:node', 'lock:verify', 'ci', '--no-audit', '--no-fund', 'verify:licenses', 'test', 'rea:inspect', 'release:preflight', 'audit', '--audit-level=high', 'dist:', 'release:prepare', 'release:verify:']) {
    assert.ok(script.includes(step), `local release script includes ${step}`);
  }
  assert.match(script, /process\.versions\.node/);
  assert.match(script, /process\.platform/);
  assert.match(script, /CSC_IDENTITY_AUTO_DISCOVERY/);
  assert.doesNotMatch(script, /publish always|gh release create/i);
});

test('dependency-maintenance workflows use GitHub-hosted Linux', () => {
  for (const file of ['.github/workflows/generate-lockfile.yml', '.github/workflows/generate-third-party-notices.yml']) {
    assert.match(read(file), /runs-on: ubuntu-latest/, file);
    assert.doesNotMatch(read(file), /runs-on: self-hosted/, file);
  }
});


test('installer matrix maps every OS to GitHub-hosted runners', () => {
  const workflow = read('.github/workflows/build-release.yml');
  const matrix = read('src/release/build-matrix.js');
  const collector = read('scripts/create-release-manifest.js');
  assert.match(workflow, /runs-on: \x24\{\{ matrix\.runner \}\}/);
  assert.match(matrix, /'windows-latest'/);
  assert.match(matrix, /'macos-latest'/);
  assert.match(matrix, /'ubuntu-latest'/);
  assert.ok(collector.includes('build.runner !== expectedRunner'));
  assert.doesNotMatch(workflow, /self-hosted/i);
  assert.doesNotMatch(matrix, /self-hosted/i);
});

test('README freshness check uses a lightweight GitHub-hosted runner', () => {
  const workflow = read('.github/workflows/readme-freshness.yml');
  assert.match(workflow, /runs-on: ubuntu-slim/);
  assert.doesNotMatch(workflow, /runs-on: self-hosted/);
});

test('README freshness script remains compatible with macOS system Bash 3.2', () => {
  const workflow = read('.github/workflows/readme-freshness.yml');
  assert.doesNotMatch(workflow, /\bmapfile\b/, 'macOS Bash 3.2 does not provide mapfile');
  assert.match(workflow, /while IFS= read -r file; do/, 'changed files are processed with Bash 3.2-compatible syntax');
});

test('README freshness workflow keeps its fork pull-request guard on hosted CI', () => {
  const workflow = read('.github/workflows/readme-freshness.yml');
  const guard = /if:\s*github\.event_name != 'pull_request' \|\| github\.event\.pull_request\.head\.repo\.full_name == github\.repository/;
  assert.match(workflow, /pull_request:/);
  assert.match(workflow, /runs-on:\s*ubuntu-slim/);
  assert.match(workflow, guard);
});


test('all third-party workflow actions are pinned to full commit SHAs', () => {
  const workflowDirectory = path.join(root, '.github', 'workflows');
  const workflowFiles = fs.readdirSync(workflowDirectory).filter(file => file.endsWith('.yml'));
  for (const file of workflowFiles) {
    const workflow = read('.github/workflows/' + file);
    for (const line of workflow.split(/\r?\n/)) {
      const match = /^\s*uses:\s*([^\s#]+)/.exec(line);
      if (!match || match[1].startsWith('./')) continue;
      assert.match(match[1], /@[0-9a-f]{40}$/, file + ' must pin ' + match[1] + ' to a full commit SHA');
    }
  }
});


test('Windows self-hosted runner setup targets the correct private repository and isolates its download', () => {
  const setup = read('tools/runner-setup/windows/Install-Brightdesk-Windows-Runner.ps1');

  assert.match(setup, /\$RepositoryUrl = "https:\/\/github\.com\/\$Owner\/\$RepositoryName"/);
  assert.doesNotMatch(setup, /connormolloy12/);
  assert.match(setup, /RunnerVersion = '2\.338\.2'/);
  assert.match(setup, /ExpectedSha256 = '[a-f0-9]{64}'/);
  assert.match(setup, /\[guid\]::NewGuid\(\)/);
  assert.match(setup, /\[System\.IO\.Path\]::GetTempPath\(\)/);
  assert.doesNotMatch(setup, /if \(Test-Path -LiteralPath \$archivePath\)/);
  assert.match(setup, /already contains files[\s\S]*Nothing was overwritten/);
  assert.match(setup, /Type REGISTER to continue/);
  assert.match(setup, /install --id Git\.Git/);
  assert.match(setup, /install --id GitHub\.cli/);
  assert.match(setup, /auth login --hostname github\.com --git-protocol https --web/);
  assert.match(setup, /api --method POST \$RegistrationEndpoint/);
  assert.match(setup, /'--token', \$registrationToken/);
  assert.match(setup, /Remove-Variable -Name registrationToken/);
  assert.doesNotMatch(setup, /Paste the one-time registration token/);
});


test('private Mac runner bootstrap is pinned, repository-scoped and token-safe', () => {
  const setupPath = path.join(root, 'tools/runner-setup/macos/Start-Brightdesk-Mac-Foundation-Runners.sh');
  const setup = read('tools/runner-setup/macos/Start-Brightdesk-Mac-Foundation-Runners.sh');
  const repositories = [
    'Brightdesk-Common-Actions',
    'Brightdesk-Developer-Tools',
    'Brightdesk-Extensions',
    'Brightdesk-Wiki',
    'Brightdesk-Release-Tools',
    'Brightdesk-Services',
    'Brightdesk-Assets',
    'Brightdesk-Lists'
  ];

  assert.ok(setup.includes("RUNNER_VERSION='2.338.2'"));
  assert.ok(setup.includes("ARCHIVE_SHA256='25a065af409ffa317ab4d5a3b614dd15fc9c40f2172bc1b35a1b1258e919a388'"));
  assert.ok(setup.includes('actions-runner-osx-arm64-'));
  assert.ok(setup.includes('shasum -a 256'));
  assert.ok(setup.includes('registration_endpoint="repos/$OWNER/$repository/actions/runners/registration-token"'));
  assert.ok(setup.includes("registration_token=\"$(gh api --method POST \"$registration_endpoint\" --jq '.token')\""));
  assert.ok(setup.includes('--token "$registration_token"'));
  assert.ok(!setup.includes('gh auth token --hostname github.com'));
  assert.ok(!setup.includes('RUNNER_CFG_PAT="$github_pat" ./config.sh'));
  assert.ok(setup.includes('Reusing previously verified runner files:'));
  assert.ok(setup.includes('--unattended'));
  assert.ok(setup.includes('config_args=(--url "$repository_url" --token "$registration_token" --name "$runner_name" --runnergroup \'Default\' --work \'_work\' --unattended)'));
  assert.ok(setup.includes('./config.sh "${config_args[@]}"'));
  assert.ok(!setup.includes(') > /dev/null 2>&1; then'));
  assert.ok(!setup.includes('configure.log'));
  assert.ok(!setup.includes('launchctl'));
  assert.ok(!setup.includes('sudo'));
  assert.ok(setup.includes('nohup ./run.sh'));
  assert.ok(setup.includes('Type REGISTER to continue'));
  assert.ok(setup.includes('The existing runner path is not a normal directory:'));
  assert.ok(setup.includes('The existing runner folder already contains runner configuration:'));
  assert.ok(setup.includes('A compatible Mac runner is already registered but offline'));
  assert.ok(setup.includes('brightdesk-product-ci'));
  for (const repository of repositories) assert.ok(setup.includes("'" + repository + "'"), repository);
  assert.ok(!setup.includes('ubuntu-latest'));
  assert.ok(!setup.includes('windows-latest'));
  assert.ok(!setup.includes('macos-latest'));
  execFileSync('bash', ['-n', setupPath], { stdio: 'pipe' });
});

test('Mac runner setup documentation explains scope, token handling and no-service operation', () => {
  const instructions = read('tools/runner-setup/macos/README.txt');
  const releaseGuide = read('docs/LOCAL-RELEASE-VERIFICATION.md');

  assert.match(instructions, /Apple-silicon Mac only/);
  assert.ok(instructions.includes('The GitHub CLI credential is used only by `gh api` to request a short-lived registration token for the specific repository.'));
  assert.ok(instructions.includes('The temporary registration token is passed to the official `config.sh --token` option, as required by the runner configurator.'));
  assert.ok(instructions.includes('It is not printed or saved to a file and is cleared from the setup script immediately after configuration.'));
  assert.ok(instructions.includes('They do not auto-start after logout or reboot.'));
  assert.ok(releaseGuide.includes('Start-Brightdesk-Mac-Foundation-Runners.sh'));
  assert.match(releaseGuide, /Brightdesk-Common-Actions/);
});

test('Windows runner setup explicitly supports Windows 10 and Windows 11', () => {
  const setup = read('tools/runner-setup/windows/Install-Brightdesk-Windows-Runner.ps1');
  const instructions = read('tools/runner-setup/windows/README.txt');
  const releaseGuide = read('docs/LOCAL-RELEASE-VERIFICATION.md');
  assert.match(instructions, /Windows 10 or Windows 11/);
  assert.match(releaseGuide, /64-bit Windows 10 and Windows 11/);
  assert.match(releaseGuide, /Windows 10 version 2004 \(build 19041\) or later/);
  assert.match(setup, /Is64BitOperatingSystem/);
  assert.ok(setup.includes('Get-Command git.exe'));
  assert.ok(setup.includes('Get-Command bash.exe'));
  assert.match(instructions, /Git for Windows/);
  assert.match(releaseGuide, /The release workflow already targets/);
});

test('release jobs use ephemeral hosted runners without caches or cleanup hooks', () => {
  const workflow = read('.github/workflows/build-release.yml');
  const checkoutCount = (workflow.match(/uses: actions\/checkout@/g) || []).length;
  const noCredentialPersistence = (workflow.match(/persist-credentials: false/g) || []).length;
  assert.ok(checkoutCount > 0);
  assert.equal(checkoutCount, noCredentialPersistence);
  assert.doesNotMatch(workflow, /runner-workspace-cleanup/);
  assert.doesNotMatch(workflow, /cleanup-runner-workspace/);
  assert.doesNotMatch(workflow, /cache: npm/);
  assert.ok(workflow.includes('node-version: 24.22.3'));
});

test('Suite CI uses GitHub-hosted macOS and does not depend on local runners', () => {
  const workflow = read('.github/workflows/ci.yml');
  assert.ok(workflow.includes('runs-on: macos-latest'));
  assert.ok(workflow.includes('persist-credentials: false'));
  assert.ok(!workflow.includes('cache: npm'));
  assert.ok(!workflow.includes('runner-workspace-cleanup'));
  assert.ok(!workflow.includes('runs-on: self-hosted'));
});

test('Linux CI builds and tests the native engine on GitHub-hosted Ubuntu', () => {
  const workflow = read('.github/workflows/ci.yml');
  const job = workflow.split('  linux-native:')[1] ?? '';
  assert.match(job, /runs-on: ubuntu-latest/);
  assert.match(job, /node-version: 24\.22\.3/);
  assert.match(job, /toolchain: 1\.100\.1/);
  assert.match(job, /npm run native:build/);
  assert.match(job, /BRIGHTDESK_REQUIRE_NATIVE_ENGINE: "1"/);
  assert.match(job, /run: npm test/);
  assert.doesNotMatch(job, /self-hosted/);
});

test('release collector uses one checkout of the exact Suite workflow commit', () => {
  const workflow = read('.github/workflows/build-release.yml');
  const collectStart = workflow.indexOf('  collect:');
  const publishStart = workflow.indexOf('  publish-release:', collectStart);
  assert.ok(collectStart >= 0 && publishStart > collectStart);
  const collect = workflow.slice(collectStart, publishStart);
  const checkoutStart = collect.indexOf('- name: Check out the exact Suite workflow commit');
  const setupStart = collect.indexOf('- name: Set up the Suite-pinned Node.js version', checkoutStart);
  assert.ok(checkoutStart >= 0 && setupStart > checkoutStart, 'collector checkout exists');
  const checkout = collect.slice(checkoutStart, setupStart);
  assert.ok(checkout.includes('persist-credentials: false'));
  assert.ok(checkout.includes('ref: ' + '$' + '{{ github.sha }}'));
  assert.equal(checkout.split('        with:').length - 1, 1);
});


test('all active Suite workflows use GitHub-hosted runners', () => {
  const hosted = [
    ['.github/workflows/ci.yml', 'macos-latest'],
    ['.github/workflows/quality.yml', 'macos-latest'],
    ['.github/workflows/rust-engine.yml', 'macos-latest'],
    ['.github/workflows/verify-macos-installer.yml', 'macos-latest'],
    ['.github/workflows/readme-freshness.yml', 'ubuntu-slim'],
    ['.github/workflows/generate-lockfile.yml', 'ubuntu-latest'],
    ['.github/workflows/generate-third-party-notices.yml', 'ubuntu-latest']
  ];
  for (const [file, runner] of hosted) {
    const active = read(file);
    assert.ok(active.includes('runs-on: ' + runner), file + ' uses ' + runner);
    assert.doesNotMatch(active, /runs-on: self-hosted/, file);
  }
  const release = read('.github/workflows/build-release.yml');
  const matrix = read('src/release/build-matrix.js');
  assert.match(release, /runs-on: \x24\{\{ matrix\.runner \}\}/);
  for (const runner of ['windows-latest', 'macos-latest', 'ubuntu-latest']) {
    assert.ok(matrix.includes(runner), runner + ' must be mapped by the release matrix');
  }
  assert.doesNotMatch(release, /self-hosted/);
});


test('Linux x64 runner bootstrap supports WSL 2 on Windows 10 and Windows 11', () => {
  const setupPath = path.join(root, 'tools', 'runner-setup', 'linux', 'Install-Brightdesk-Linux-Runner.sh');
  const setup = read('tools/runner-setup/linux/Install-Brightdesk-Linux-Runner.sh');
  const instructions = read('tools/runner-setup/linux/README.txt');
  const releaseGuide = read('docs/LOCAL-RELEASE-VERIFICATION.md');
  assert.ok(instructions.includes('Windows 10 version 2004 (Build 19041) or later, or Windows 11.'));
  assert.ok(instructions.includes('Ubuntu 22.04 LTS or Ubuntu 24.04 LTS.'));
  assert.ok(setup.includes("RUNNER_VERSION='2.338.2'"));
  assert.match(setup, /ARCHIVE_SHA256='[a-f0-9]{64}'/);
  assert.ok(setup.includes('microsoft-standard-WSL2'));
  assert.ok(setup.includes("'22.04'|'24.04'"));
  assert.ok(setup.includes('gh api --method POST'));
  assert.ok(setup.includes('pgrep -f -o'));
  assert.ok(setup.includes('nohup ./run.sh'));
  assert.ok(releaseGuide.includes('Install-Brightdesk-Linux-Runner.sh'));
  assert.ok(releaseGuide.includes('post-job cleanup action'));
  execFileSync('bash', ['-n', setupPath], { stdio: 'pipe' });
});

test('README freshness exempts internal workflows, runner setup and test-only changes', () => {
  const workflow = read('.github/workflows/readme-freshness.yml');
  assert.ok(workflow.includes('.github/**'));
  assert.ok(workflow.includes('tools/runner-setup/**'));
  assert.ok(workflow.includes('tests/**'));
  assert.ok(workflow.includes('test/**'));
  assert.ok(workflow.includes('scripts/cleanup-runner-workspace.js'));
});


test('Windows runner can be started from one verified download', () => {
  const instructions = read('tools/runner-setup/windows/README.txt');
  const launcher = read('tools/runner-setup/windows/Start-Brightdesk-Windows-Runner.cmd');
  const installer = read('tools/runner-setup/windows/Install-Brightdesk-Windows-Runner.ps1');
  const releaseGuide = read('docs/LOCAL-RELEASE-VERIFICATION.md');
  assert.ok(instructions.includes('Download only Start-Brightdesk-Windows-Runner.cmd'));
  assert.ok(instructions.includes('downloads the PowerShell installer automatically'));
  assert.ok(instructions.includes('browser/device sign-in flow'));
  assert.ok(instructions.includes('You do NOT need to open the runner setup page or copy/paste a registration token.'));
  assert.ok(instructions.includes('only if either is missing'));
  assert.ok(instructions.includes('There is no setup ZIP.'));
  const installerUrl = /^set "INSTALLER_URL=(.+)"$/m.exec(launcher)?.[1];
  assert.ok(installerUrl, 'launcher pins a PowerShell installer URL');
  assert.match(installerUrl, /\/[a-f0-9]{40}\/tools\/runner-setup\/windows\/Install-Brightdesk-Windows-Runner\.ps1$/);
  const expectedInstallerHash = /^set "INSTALLER_SHA256=([a-f0-9]{64})"$/m.exec(launcher)?.[1];
  assert.ok(expectedInstallerHash, 'launcher pins the PowerShell installer SHA-256');
  assert.equal(expectedInstallerHash, createHash('sha256').update(installer, 'utf8').digest('hex'));
  assert.ok(launcher.includes('Invoke-WebRequest'));
  assert.ok(launcher.includes('Get-FileHash'));
  assert.ok(launcher.includes('powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%INSTALLER_PATH%"'));
  assert.ok(!launcher.includes('%~dp0Install-Brightdesk-Windows-Runner.ps1'));
  assert.ok(installer.includes('Get-Command git.exe'));
  assert.ok(installer.includes('Get-Command bash.exe'));
  assert.ok(installer.includes('install --id Git.Git'));
  assert.ok(installer.includes('install --id GitHub.cli'));
  assert.ok(installer.includes('--web'));
  assert.ok(installer.includes('api --method POST $RegistrationEndpoint'));
  assert.ok(installer.includes("'--token', $registrationToken"));
  assert.ok(releaseGuide.includes('Download only the [single Windows launcher file]'));
});
