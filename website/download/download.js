"use strict";
// The Brightdesk download page. It asks GitHub for the latest official release of each product and offers the
// installer for the visitor's computer. Before a release exists it says so, and offers nothing.
((root) => {
  const OWNER = "https://github.com/conz20/";
  // The first kind is the one most people want. The rest are offered beside it.
  const KINDS = {
    windows: [[".exe", "Download"]],
    mac: [
      [".dmg", "Download"],
      [".pkg", "Package (.pkg)"],
    ],
    linux: [
      [".deb", "Download .deb"],
      [".AppImage", "AppImage"],
    ],
  };

  function computerOf({
    userAgent = "",
    platform = "",
    maxTouchPoints = 0,
  } = {}) {
    if (/android|iphone|ipad|ipod/i.test(userAgent)) return null;
    // An iPad says it is a Mac, but no Mac has a touch screen.
    if (/mac/i.test(platform) || /macintosh/i.test(userAgent))
      return maxTouchPoints > 1 ? null : "mac";
    if (/win/i.test(platform) || /windows/i.test(userAgent)) return "windows";
    if (/linux|x11/i.test(platform + userAgent)) return "linux";
    return null;
  }

  // The installers in a release for one kind of computer. Only files kept in the product's own repository count.
  function installersIn(release, repository, computer) {
    const home = `${OWNER}${repository}/releases/download/`;
    const files = (release?.assets || []).filter((file) =>
      String(file?.browser_download_url).startsWith(home),
    );
    return KINDS[computer].flatMap(([ending, words]) => {
      const file = files.find((item) =>
        item.name.toLowerCase().endsWith(ending.toLowerCase()),
      );
      return file
        ? [
            {
              words,
              url: file.browser_download_url,
              size: `${Math.max(1, Math.round(file.size / 1e6))} MB`,
            },
          ]
        : [];
    });
  }

  const versionOf = (release) =>
    /^v?(\d+\.\d+\.\d+)$/.exec(release?.tag_name || "")?.[1] || null;

  // Answers { state: 'ready', release }, { state: 'unreleased' } or { state: 'unknown' }.
  async function latestRelease(repository, request = root.fetch) {
    try {
      const answer = await request(
        `https://api.github.com/repos/conz20/${repository}/releases/latest`,
        {
          headers: { Accept: "application/vnd.github+json" },
          signal: AbortSignal.timeout(10000),
        },
      );
      if (answer.status === 404) return { state: "unreleased" };
      if (!answer.ok) return { state: "unknown" };
      const release = await answer.json();
      return versionOf(release)
        ? { state: "ready", release }
        : { state: "unknown" };
    } catch {
      return { state: "unknown" };
    }
  }

  if (typeof module === "object") {
    module.exports = { computerOf, installersIn, versionOf, latestRelease };
    return;
  }

  const { document } = root;
  const NAMES = { windows: "Windows", mac: "Mac", linux: "Linux" };
  const products = [...document.querySelectorAll("[data-repository]")];
  const answers = new Map();
  let computer = computerOf(root.navigator) || "windows";

  const link = (href, words, className) => {
    const made = document.createElement("a");
    Object.assign(made, { href, className, textContent: words });
    return made;
  };

  function showProduct(product) {
    const place = product.querySelector(".get");
    const { repository, name } = product.dataset;
    const answer = answers.get(repository);
    if (!answer) return;
    if (answer.state === "unreleased")
      place.replaceChildren(
        Object.assign(document.createElement("span"), {
          className: "quiet",
          textContent: "Not released yet",
        }),
      );
    else if (answer.state === "unknown")
      place.replaceChildren(
        link(`${OWNER}${repository}/releases`, "See on GitHub", "other"),
      );
    else {
      const files = installersIn(answer.release, repository, computer);
      if (!files.length)
        place.replaceChildren(
          Object.assign(document.createElement("span"), {
            className: "quiet",
            textContent: `Not available for ${NAMES[computer]} yet`,
          }),
        );
      else
        place.replaceChildren(
          ...files.map((file, at) => {
            const made = link(file.url, file.words, at ? "other" : "main");
            made.setAttribute(
              "aria-label",
              `${file.words}: ${name} ${versionOf(answer.release)} for ${NAMES[computer]}, ${file.size}`,
            );
            made.title = `Version ${versionOf(answer.release)}, ${file.size}`;
            return made;
          }),
        );
    }
  }

  function show() {
    for (const button of document.querySelectorAll("[data-computer]"))
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.computer === computer),
      );
    for (const part of document.querySelectorAll("[data-for]"))
      part.hidden = part.dataset.for !== computer;
    products.forEach(showProduct);
    const states = [...answers.values()].map((answer) => answer.state);
    const note = document.getElementById("note");
    if (states.length < products.length) return;
    if (states.every((state) => state === "unreleased"))
      note.textContent =
        "Brightdesk has not been released yet. Downloads appear here once it is.";
    else if (states.includes("unknown"))
      note.textContent =
        "GitHub could not be reached for every product. Try again in a while, or use the links to GitHub.";
    else note.textContent = "";
    note.hidden = !note.textContent;
  }

  for (const button of document.querySelectorAll("[data-computer]"))
    button.addEventListener("click", () => {
      computer = button.dataset.computer;
      show();
    });
  show();
  for (const product of products)
    void latestRelease(product.dataset.repository, root.fetch.bind(root)).then(
      (answer) => {
        answers.set(product.dataset.repository, answer);
        show();
      },
    );
})(globalThis);
