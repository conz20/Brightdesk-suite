"use strict";

// Finds, removes and offers downloads for the separately installed Brightdesk programs.
// The operating system is the only source of truth: nothing here is remembered by the Suite.

const { execFile } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const {
  PRODUCT_MANIFEST,
  buildProductLaunchRequest,
} = require("./product-launcher");
const { isNewerVersion } = require('./update-notices');

const RELEASE_REPOSITORIES = Object.freeze({
  pages: "Brightdesk-Pages",
  sheets: "Brightdesk-Sheets",
  slides: "Brightdesk-Decks",
  notes: "Brightdesk-Notes",
  database: "Brightdesk-Database",
  forms: "Brightdesk-Forms",
  lists: "Brightdesk-Lists",
  planner: "Brightdesk-Planner",
  todo: "Brightdesk-To-Do",
  loop: "Brightdesk-Workspace",
});
const WINDOWS_UNINSTALL_KEYS = Object.freeze([
  "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall",
  "HKLM\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall",
]);

function runCommand(command, args, { timeout = 15000 } = {}) {
  return new Promise((resolve, reject) => {
    execFile(
      command,
      args,
      { timeout, windowsHide: true, maxBuffer: 16 * 1024 * 1024 },
      (error, stdout) => {
        if (error) reject(error);
        else resolve(String(stdout));
      },
    );
  });
}

function productEntry(id) {
  if (!Object.hasOwn(PRODUCT_MANIFEST, id))
    throw new Error("Unsupported Brightdesk product.");
  return PRODUCT_MANIFEST[id];
}

function parseWindowsUninstallEntries(output) {
  const entries = [];
  let values = null;
  for (const line of output.split(/\r?\n/)) {
    if (/^HKEY_/i.test(line)) {
      values = {};
      entries.push(values);
      continue;
    }
    const match = /^\s+(\S+)\s+REG_\w+\s+(.*)$/.exec(line);
    if (match && values) values[match[1]] = match[2].trim();
  }
  return entries;
}

function splitWindowsUninstaller(commandLine, name) {
  const match = /^"([^"]+)"\s*(.*)$/.exec(commandLine || "");
  // Only the uninstaller that belongs to this product may ever be started.
  if (
    !match ||
    path.win32.basename(match[1]).toLowerCase() !==
      `uninstall brightdesk ${name}.exe`.toLowerCase()
  )
    return null;
  return {
    command: match[1],
    args: match[2]
      .split(/\s+/)
      .filter((argument) => /^\/(currentuser|allusers)$/i.test(argument)),
  };
}

async function findWindowsProducts({ run }) {
  const listings = await Promise.all(
    WINDOWS_UNINSTALL_KEYS.map((key) =>
      run("reg.exe", ["query", key, "/s"]).catch(() => ""),
    ),
  );
  const entries = listings.flatMap(parseWindowsUninstallEntries);
  return Object.fromEntries(
    Object.entries(PRODUCT_MANIFEST).map(([id, { name }]) => {
      const found = entries.find(
        (entry) =>
          entry.DisplayName === `Brightdesk ${name}` ||
          entry.DisplayName === `Brightdesk ${name} ${entry.DisplayVersion}`,
      );
      if (!found) return [id, { installed: false }];
      const uninstaller = splitWindowsUninstaller(found.UninstallString, name);
      return [
        id,
        {
          installed: true,
          version: found.DisplayVersion || null,
          removal: uninstaller && { kind: "run", ...uninstaller },
        },
      ];
    }),
  );
}

async function findMacProducts({ run, exists, homeDir }) {
  return Object.fromEntries(
    await Promise.all(
      Object.entries(PRODUCT_MANIFEST).map(async ([id, { name }]) => {
        const bundle = [
          "/Applications",
          path.posix.join(homeDir, "Applications"),
        ]
          .map((folder) => path.posix.join(folder, `Brightdesk ${name}.app`))
          .find((candidate) => exists(candidate));
        if (!bundle) return [id, { installed: false }];
        const version = await run("/usr/bin/plutil", [
          "-extract",
          "CFBundleShortVersionString",
          "raw",
          "-o",
          "-",
          `${bundle}/Contents/Info.plist`,
        ]).then(
          (text) => text.trim() || null,
          () => null,
        );
        return [
          id,
          {
            installed: true,
            version,
            removal: { kind: "trash", path: bundle },
          },
        ];
      }),
    ),
  );
}

async function findLinuxProducts({ run, exists, env, homeDir }) {
  return Object.fromEntries(
    await Promise.all(
      Object.keys(PRODUCT_MANIFEST).map(async (id) => {
        let desktopFile;
        try {
          [, desktopFile] = buildProductLaunchRequest(id, {
            platform: "linux",
            env,
            homeDir,
            exists,
          }).args;
        } catch (error) {
          if (error.code === "PRODUCT_NOT_INSTALLED")
            return [id, { installed: false }];
          throw error;
        }
        try {
          const owner = (await run("dpkg-query", ["-S", desktopFile]))
            .split(":")[0]
            .trim();
          if (!/^brightdesk-[a-z-]+$/.test(owner))
            throw new Error("Not a Brightdesk package.");
          const version = (
            await run("dpkg-query", ["-W", "-f=${Version}", owner])
          ).trim();
          return [
            id,
            {
              installed: true,
              version,
              removal: {
                kind: "run",
                command: "pkexec",
                args: ["apt-get", "remove", "-y", owner],
              },
            },
          ];
        } catch {
          // Registered by hand, for example from an AppImage. The Suite does not know which file it is.
          return [id, { installed: true, version: null, removal: null }];
        }
      }),
    ),
  );
}

function readLinuxPrograms() {
  return fs.readdirSync('/proc').filter(name => /^\d+$/.test(name)).flatMap(pid => {
    // A program can end while it is being read, and other people's programs cannot be read.
    try { return [fs.readlinkSync(`/proc/${pid}/exe`)]; } catch { return []; }
  });
}

async function findRunningProducts(options = {}) {
  const { platform = process.platform, run = runCommand, linuxPrograms = readLinuxPrograms } = options;
  let programs;
  if (platform === 'win32') programs = (await run('tasklist.exe', ['/FO', 'CSV', '/NH'])).split(/\r?\n/).map(line => /^"([^"]+)"/.exec(line)?.[1] || '');
  else if (platform === 'darwin') programs = (await run('/bin/ps', ['-axo', 'comm='])).split('\n').filter(line => line.includes('.app/Contents/MacOS/'));
  else programs = linuxPrograms();
  const names = new Set(programs.map(program => program.trim().split('/').at(-1).toLowerCase()));
  return Object.entries(PRODUCT_MANIFEST).filter(([, entry]) => {
    if (platform === 'win32') return names.has(`brightdesk ${entry.name}.exe`.toLowerCase());
    if (platform === 'darwin') return names.has(`brightdesk ${entry.name}`.toLowerCase());
    return names.has(entry.fallbackDesktopFile.replace(/\.desktop$/, ''));
  }).map(([id]) => id);
}

// Looks for a newer Suite and newer versions of the installed programs.
async function findUpdates(suiteVersion, options = {}) {
  const installed = Object.entries(await findInstalledProducts(options)).filter(([, product]) => product.installed && product.version);
  const newer = async (search, version) => {
    const release = await search;
    return release.available && isNewerVersion(release.version, version) ? release.version : null;
  };
  // With Resource Delivery one sealed list has the versions of all the apps.
  const versions = options.findProductVersions && installed.length ? options.findProductVersions() : null;
  const findRelease = id => versions ? versions.then(all => ({ available: Boolean(all[id]), version: all[id] })) : findProductRelease(id, options);
  const [suite, ...products] = await Promise.allSettled([
    newer(findSuiteRelease(options), suiteVersion),
    ...installed.map(([id, { version }]) => newer(findRelease(id), version))
  ]);
  return {
    suite: suite.value ?? null,
    products: Object.fromEntries(installed.map(([id], index) => [id, products[index].value]).filter(([, version]) => version)),
    failed: [suite, ...products].filter(check => check.status === 'rejected').length
  };
}

async function findInstalledProducts(options = {}) {
  const settings = {
    platform: process.platform,
    env: process.env,
    homeDir: os.homedir(),
    exists: fs.existsSync,
    run: runCommand,
    ...options,
  };
  if (settings.platform === "win32") return findWindowsProducts(settings);
  if (settings.platform === "darwin") return findMacProducts(settings);
  if (settings.platform === "linux") return findLinuxProducts(settings);
  throw new Error("Unsupported operating system for Brightdesk products.");
}

async function uninstallProduct(id, { trashItem, ...options } = {}) {
  const { name } = productEntry(id);
  const product = (await findInstalledProducts(options))[id];
  if (!product.installed)
    throw new Error(`Brightdesk ${name} is not installed.`);
  if (!product.removal)
    throw new Error(
      `The Suite cannot remove this copy of Brightdesk ${name}. Remove it the same way it was added to this computer.`,
    );
  if (product.removal.kind === "trash") await trashItem(product.removal.path);
  else
    await (options.run || runCommand)(
      product.removal.command,
      product.removal.args,
      { timeout: 10 * 60 * 1000 },
    );
  return { ok: true };
}

// Asks GitHub only when the person presses Install or Update. The official page is opened in the
// browser; the Suite never runs a downloaded file by itself.
async function findProductRelease(id, options) {
  const { name } = productEntry(id);
  return readLatestRelease(RELEASE_REPOSITORIES[id], name, options);
}

const findSuiteRelease = options => readLatestRelease('Brightdesk-suite', 'Office Suite', options);

async function readLatestRelease(repositoryName, name, { fetch: request = fetch } = {}) {
  const repository = `conz20/${repositoryName}`;
  const response = await request(
    `https://api.github.com/repos/${repository}/releases/latest`,
    { headers: { Accept: "application/vnd.github+json" } },
  );
  if (response.status === 404)
    return {
      available: false,
      reason: 'unreleased',
      message: `Brightdesk ${name} has not been released yet, so there is nothing to download.`,
    };
  if (!response.ok)
    throw new Error(`Brightdesk could not check for ${name}. Try again later.`);
  const release = await response.json();
  const version = /^v?(\d+\.\d+\.\d+)$/.exec(release.tag_name || "")?.[1];
  if (!version)
    throw new Error(`The latest ${name} release has no usable version number.`);
  return {
    available: true,
    version,
    url: `https://github.com/${repository}/releases/tag/${release.tag_name}`,
  };
}

module.exports = { findInstalledProducts, findProductRelease, findRunningProducts, findSuiteRelease, findUpdates, uninstallProduct };
