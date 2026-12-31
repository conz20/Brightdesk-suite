"use strict";

// Installs the finished Suite the way a customer does, uses it without internet, installs it again over the top,
// uninstalls it, and checks at every step that the customer's settings are kept. Meant for a clean test computer:
// it installs and removes programs. The ten apps have the same check in their own repositories.
//
// usage: node scripts/verify-installer.js <win|mac|linux> <folder with the installers>

const { execFileSync, spawnSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const {
  build: { productName },
} = require("../package.json");

const SYSTEMS = { win: "win32", mac: "darwin", linux: "linux" };
const pause = (ms) =>
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const say = (message) => console.log(`[${productName}] ${message}`);
const run = (command, args, options = {}) =>
  execFileSync(command, args, { stdio: "inherit", ...options });
const read = (command, args) =>
  execFileSync(command, args, { encoding: "utf8" }).trim();

function findInstaller(folder, ending) {
  const found = fs.readdirSync(folder).filter((name) => name.endsWith(ending));
  if (found.length !== 1)
    throw new Error(`Expected one ${ending} installer, found ${found.length}.`);
  return path.join(folder, found[0]);
}

// The program a Linux menu entry starts, with or without quote marks around it.
function menuProgram(entry) {
  const start = /^Exec=(?:"([^"]+)"|(\S+))/m.exec(entry);
  if (!start)
    throw new Error("The applications menu entry does not start a program.");
  return start[1] || start[2];
}

function untilGone(item) {
  for (let i = 0; i < 120 && fs.existsSync(item); i += 1) pause(500);
  if (fs.existsSync(item))
    throw new Error(`Uninstalling left the program behind: ${item}`);
}

function useSuite(program, profile, ...more) {
  if (!fs.existsSync(program))
    throw new Error(`The installer did not put the Suite at ${program}.`);
  const result = spawnSync(
    process.execPath,
    [
      path.join(__dirname, "verify-installed-suite.js"),
      program,
      `--profile=${profile}`,
      ...more,
    ],
    { stdio: "inherit" },
  );
  if (result.status !== 0)
    throw new Error(`The installed Suite failed its check: ${program}`);
}

function windows(folder) {
  const file = findInstaller(folder, ".exe");
  const home = path.join(
    process.env.RUNNER_TEMP || os.tmpdir(),
    "BrightdeskSuiteInstalled",
  );
  return [
    {
      label: "Windows installer",
      install: () => {
        // Windows reads everything after /D= as the folder, so it comes last and without quote marks.
        run(file, ["/S", "/currentuser", `/D=${home}`], {
          windowsVerbatimArguments: true,
        });
        return path.join(home, `${productName}.exe`);
      },
      uninstall: () => {
        const remover = fs
          .readdirSync(home)
          .find((name) => /^Uninstall .*\.exe$/i.test(name));
        if (!remover)
          throw new Error("The installer did not add an uninstaller.");
        run(path.join(home, remover), ["/S", "/currentuser"]);
      },
    },
  ];
}

function mac(folder) {
  const bundle = `/Applications/${productName}.app`;
  const program = path.join(bundle, "Contents", "MacOS", productName);
  const uninstall = () => run("sudo", ["rm", "-rf", bundle]);
  return [
    {
      label: "macOS disk image",
      install: () => {
        const mount = fs.mkdtempSync(
          path.join(os.tmpdir(), "brightdesk-disk-"),
        );
        run(
          "hdiutil",
          [
            "attach",
            "-nobrowse",
            "-readonly",
            "-mountpoint",
            mount,
            findInstaller(folder, ".dmg"),
          ],
          {
            input: "Y\n",
            env: { ...process.env, PAGER: "cat" },
            stdio: ["pipe", "ignore", "inherit"],
          },
        );
        try {
          uninstall();
          run("sudo", [
            "ditto",
            path.join(mount, `${productName}.app`),
            bundle,
          ]);
        } finally {
          run("hdiutil", ["detach", mount, "-force"], { stdio: "ignore" });
        }
        return program;
      },
      uninstall,
    },
    {
      label: "macOS package",
      install: () => {
        run("sudo", [
          "installer",
          "-pkg",
          findInstaller(folder, ".pkg"),
          "-target",
          "/",
        ]);
        return program;
      },
      uninstall,
    },
  ];
}

function linux(folder) {
  const deb = findInstaller(folder, ".deb");
  const name = read("dpkg-deb", ["-f", deb, "Package"]);
  const sudo = process.getuid() === 0 ? [] : ["sudo"];
  const apt = (...args) => {
    const [command, ...rest] = [
      ...sudo,
      "env",
      "DEBIAN_FRONTEND=noninteractive",
      "apt-get",
      "-y",
      ...args,
    ];
    run(command, rest);
  };
  return [
    {
      label: "Linux deb package",
      install: () => {
        apt("install", "--reinstall", "--allow-downgrades", deb);
        const entry = read("dpkg", ["-L", name])
          .split("\n")
          .find((item) =>
            /\/usr\/share\/applications\/.+\.desktop$/.test(item),
          );
        if (!entry)
          throw new Error(
            "The package did not add itself to the applications menu.",
          );
        return menuProgram(fs.readFileSync(entry, "utf8"));
      },
      uninstall: () => apt("remove", name),
    },
    {
      label: "Linux AppImage",
      install: () => {
        const source = findInstaller(folder, ".AppImage");
        const home = path.join(os.tmpdir(), "brightdesk-suite-appimage");
        const program = path.join(home, path.basename(source));
        fs.mkdirSync(home, { recursive: true });
        fs.copyFileSync(source, program);
        fs.chmodSync(program, 0o755);
        return program;
      },
      uninstall: (program) => fs.rmSync(program),
    },
  ];
}

function verify(way) {
  const profile = fs.mkdtempSync(
    path.join(os.tmpdir(), "brightdesk-suite-customer-"),
  );
  const settings = path.join(profile, "window-state.json");
  say(`${way.label}: installing`);
  const program = way.install();
  useSuite(program, profile);
  say(`${way.label}: installing again over the top`);
  way.install();
  useSuite(program, profile, "--reopen");
  say(`${way.label}: uninstalling`);
  way.uninstall(program);
  untilGone(program);
  if (!fs.existsSync(settings))
    throw new Error("Uninstalling took the customer's settings with it.");
  say(`${way.label}: installing again after the uninstall`);
  way.install();
  useSuite(program, profile, "--reopen");
  way.uninstall(program);
  untilGone(program);
  fs.rmSync(profile, {
    recursive: true,
    force: true,
    maxRetries: 10,
    retryDelay: 300,
  });
  say(
    `${way.label}: installed, used without internet, installed again, uninstalled, installed once more with the settings still there, and uninstalled.`,
  );
}

function main([platform, folder]) {
  if (!SYSTEMS[platform]) throw new Error("Choose win, mac or linux.");
  if (SYSTEMS[platform] !== process.platform)
    throw new Error(
      `The ${platform} installer can only be tested on that system.`,
    );
  if (!folder || !fs.existsSync(folder))
    throw new Error("Give the folder with the finished installers.");
  for (const way of { win: windows, mac, linux }[platform](
    path.resolve(folder),
  ))
    verify(way);
}

module.exports = { findInstaller, menuProgram };

if (require.main === module) main(process.argv.slice(2));
