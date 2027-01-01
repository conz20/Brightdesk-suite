"use strict";

// Opens the installed Suite with the internet cut off, chooses the dark appearance in Settings, ends the program
// without warning, opens it again and checks the choice is still there. Every outgoing request is recorded, so
// anything other than an update check fails the run. The tools follow scripts/verify-offline-work.js of the apps.
//
// usage: node scripts/verify-installed-suite.js <installed program> --profile=<folder to keep> [--reopen]
// --reopen expects the choice an earlier run left in that folder, which is how installing over the top is checked.

const { spawn, execFileSync } = require("node:child_process");
const fs = require("node:fs");
const net = require("node:net");
const path = require("node:path");

const { version } = require("../package.json");
const {
  shouldRequireFirstLaunchTerms,
} = require("../src/installer-terms-policy");

const UPDATE_HOST = "api.github.com:443";

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function until(what, check, seconds = 30) {
  const end = Date.now() + seconds * 1000;
  let last;
  while (Date.now() < end) {
    try {
      last = await check();
      if (last) return last;
    } catch (error) {
      last = error.message;
    }
    await pause(200);
  }
  throw new Error(
    `Timed out waiting for ${what}. Last answer: ${JSON.stringify(last)}`,
  );
}

// Requests to anywhere other than the update address, each named once.
function unexpectedRequests(asked) {
  return [...new Set(asked)].filter((target) => target !== UPDATE_HOST);
}

// Stands in for the internet: it notes every request and refuses it, as a lost connection would.
async function standInInternet() {
  const internet = { asked: [] };
  const server = net.createServer((socket) => {
    socket.on("error", () => {});
    socket.once("data", (data) => {
      internet.asked.push(
        data.toString("latin1").split("\r\n")[0].split(" ")[1] || "",
      );
      socket.end(
        "HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\nContent-Length: 0\r\n\r\n",
      );
    });
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  internet.port = server.address().port;
  internet.close = () => server.close();
  return internet;
}

async function freePort() {
  const server = net.createServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  await new Promise((resolve) => server.close(resolve));
  return port;
}

// Connects to one of the program's windows and runs small checks inside it.
async function openWindow(port, match) {
  const target = await until(
    `a window matching ${match}`,
    async () => {
      const targets = await (
        await fetch(`http://127.0.0.1:${port}/json/list`)
      ).json();
      return targets.find(
        (item) => item.type === "page" && match.test(item.url),
      );
    },
    60,
  );
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = () =>
      reject(new Error("The window could not be reached."));
  });
  const waiting = new Map();
  let count = 0;
  socket.onmessage = (event) => {
    const answer = JSON.parse(event.data);
    waiting.get(answer.id)?.(answer);
    waiting.delete(answer.id);
  };
  return {
    close: () => socket.close(),
    async run(source) {
      count += 1;
      const id = count;
      const answer = await new Promise((resolve, reject) => {
        const timer = setTimeout(
          () => reject(new Error("The window did not answer.")),
          15000,
        );
        waiting.set(id, (value) => {
          clearTimeout(timer);
          resolve(value);
        });
        socket.send(
          JSON.stringify({
            id,
            method: "Runtime.evaluate",
            params: {
              expression: `(${source})()`,
              returnByValue: true,
              awaitPromise: true,
              userGesture: true,
            },
          }),
        );
      });
      if (answer.error) throw new Error(answer.error.message);
      if (answer.result.exceptionDetails)
        throw new Error(
          answer.result.exceptionDetails.exception?.description ||
            "The window reported an error.",
        );
      return answer.result.result.value;
    },
  };
}

function start(program, profile, debugPort, proxyPort) {
  const proxy = `http://127.0.0.1:${proxyPort}`;
  const environment = Object.fromEntries(
    Object.entries(process.env).filter(
      ([name]) => !/proxy$/i.test(name) && name !== "NODE_OPTIONS",
    ),
  );
  const child = spawn(
    program,
    [
      `--user-data-dir=${profile}`,
      `--remote-debugging-port=${debugPort}`,
      "--remote-allow-origins=*",
      `--proxy-server=${proxy}`,
      "--proxy-bypass-list=<-loopback>",
      ...(process.platform === "linux" ? ["--no-sandbox"] : []),
    ],
    {
      // The window and the program behind it use the internet by different routes, so both lead to the stand-in.
      env: {
        ...environment,
        NODE_USE_ENV_PROXY: "1",
        HTTP_PROXY: proxy,
        HTTPS_PROXY: proxy,
        NO_PROXY: "",
        APPIMAGE_EXTRACT_AND_RUN: "1",
      },
      stdio: ["ignore", "pipe", "pipe"],
      detached: process.platform !== "win32",
    },
  );
  child.said = "";
  for (const stream of [child.stdout, child.stderr])
    stream.on("data", (data) => {
      child.said = (child.said + data).slice(-6000);
    });
  return child;
}

function killTree(pid) {
  if (process.platform === "win32")
    execFileSync("taskkill", ["/PID", String(pid), "/T", "/F"], {
      stdio: "ignore",
    });
  else process.kill(-pid, "SIGKILL");
}

// Ends the Suite at once, like a power cut, so nothing gets a last chance to save.
// Windows also reports a failure when a part of the program ended by itself a moment earlier. What counts is that the
// program is gone, so that is waited for, and only a program that stays open is an error.
async function cutPower(child, { kill = killTree, seconds = 15 } = {}) {
  const gone = () => child.exitCode !== null || child.signalCode !== null;
  if (gone()) return;
  let failure;
  try {
    kill(child.pid);
  } catch (error) {
    failure = error;
  }
  const end = Date.now() + seconds * 1000;
  while (!gone() && Date.now() < end) await pause(50);
  if (!gone())
    throw new Error(
      `The Suite did not end. ${failure?.message || ""}`.trim(),
    );
  await pause(500);
}

// Windows and macOS installers show the Terms. On Linux the Suite asks once, the first time it opens.
async function agreeToTerms(port) {
  const terms = await openWindow(port, /terms\.html/i);
  await until("the Terms", () =>
    terms.run(`() => {
    const accept = document.querySelector('#accept');
    if (!accept || accept.disabled) return false;
    setTimeout(() => accept.click(), 50);
    return true;
  }`),
  );
  terms.close();
}

async function suiteWindow(port) {
  const suite = await openWindow(port, /index\.html/i);
  await until("the Suite to finish opening", () =>
    suite.run(`() => document.readyState === 'complete'
    && ['.sidebar', '#app-manager', '#language-manager'].every(part => document.querySelector(part))`),
  );
  const installed = await suite.run("() => window.brightdesk.version");
  if (installed !== version)
    throw new Error(
      `The installed Suite is version ${installed}, not ${version}.`,
    );
  return suite;
}

const chosenAppearance = (suite) =>
  suite.run(
    `() => document.querySelector('input[name="appearance"]:checked')?.value`,
  );

async function main() {
  const program = process.argv[2] && path.resolve(process.argv[2]);
  if (!program || !fs.existsSync(program))
    throw new Error("Give the path of the installed Suite.");
  const kept = process.argv
    .find((item) => item.startsWith("--profile="))
    ?.slice("--profile=".length);
  if (!kept)
    throw new Error(
      "Give the folder that holds the customer's settings with --profile=.",
    );
  const profile = path.resolve(kept);
  const reopenOnly = process.argv.includes("--reopen");
  const internet = await standInInternet();
  let child;
  let suite;
  let problem;
  try {
    if (!reopenOnly) {
      const port = await freePort();
      child = start(program, profile, port, internet.port);
      if (
        shouldRequireFirstLaunchTerms({
          platform: process.platform,
          isPackaged: true,
        })
      )
        await agreeToTerms(port);
      suite = await suiteWindow(port);
      const before = await chosenAppearance(suite);
      if (before !== "light")
        throw new Error(
          `A new customer starts with the ${before} appearance, not light.`,
        );
      await suite.run(
        `() => document.querySelector('input[name="appearance"][value="dark"]').click()`,
      );
      await until(
        "the dark appearance to be saved",
        () =>
          JSON.parse(
            fs.readFileSync(path.join(profile, "window-state.json"), "utf8"),
          ).appearance === "dark",
        10,
      );
      suite.close();
      await cutPower(child);
    }

    // The second start also shows that the Terms are not asked for again.
    const port = await freePort();
    child = start(program, profile, port, internet.port);
    suite = await suiteWindow(port);
    await until(
      "the dark appearance after opening again",
      async () => (await chosenAppearance(suite)) === "dark",
      10,
    );

    // Asking for updates without a connection: only that fails, and the Suite keeps working.
    const found = await suite.run(
      `() => window.brightdesk.findUpdates('requested')`,
    );
    if (!found.failed)
      throw new Error(
        `An update check claimed to work without a connection: ${JSON.stringify(found)}`,
      );
    if (!internet.asked.includes(UPDATE_HOST))
      throw new Error(
        "The update check did not pass the stand-in internet, so it cannot vouch for what is sent.",
      );
    if ((await chosenAppearance(suite)) !== "dark")
      throw new Error("The Suite changed when the update check failed.");
    await pause(5000);
    const unexpected = unexpectedRequests(internet.asked);
    if (unexpected.length)
      throw new Error(
        `Unexpected outgoing requests: ${JSON.stringify(unexpected)}`,
      );
    console.log(
      `Verified the installed Suite ${version} on ${process.platform} ${process.arch} without internet: the customer's choice ${reopenOnly ? "is still there after installing again" : "survived a sudden stop"}. Only ${UPDATE_HOST} was asked for.`,
    );
  } catch (error) {
    problem = new Error(
      `${error.message}\nThe Suite said: ${child?.said.slice(-1500)}`,
    );
  }
  suite?.close();
  // A problem while tidying up must not hide the one that was found first.
  if (child)
    await cutPower(child).catch((error) => {
      if (problem) problem.message += `\nAfterwards: ${error.message}`;
      else problem = error;
    });
  internet.close();
  if (problem) throw problem;
}

module.exports = {
  UPDATE_HOST,
  cutPower,
  unexpectedRequests,
  until,
  standInInternet,
};

if (require.main === module) {
  main().then(
    () => process.exit(0),
    (error) => {
      console.error(error.message);
      process.exit(1);
    },
  );
}
