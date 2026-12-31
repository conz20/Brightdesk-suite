"use strict";
// The Brightdesk download page. It only offers a download that opens normally, with no warning to get past:
// Windows from the Microsoft Store, which signs it; Mac once Apple has checked it; Linux from GitHub.
// Anything else says "Coming soon".
((root) => {
  const OWNER = "https://github.com/conz20/";
  // Turn this on only when the Mac installers are signed and notarised by Apple and open cleanly on a real Mac.
  const MAC_IS_SIGNED = false;
  // The first kind is the one most people want. The rest are offered beside it.
  const KINDS = {
    mac: [[".dmg", "Download"]],
    linux: [
      [".deb", "Download"],
      [".AppImage", "AppImage"],
    ],
  };
  const STORE = "https://apps.microsoft.com/detail/";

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

  // Everything a customer can be offered for one product on one kind of computer.
  function offersFor(
    { store = "", repository, release },
    computer,
    macIsSigned = MAC_IS_SIGNED,
  ) {
    if (computer === "windows")
      return /^[A-Z0-9]{12}$/i.test(store)
        ? [{ words: "Download", url: STORE + store }]
        : [];
    if (computer === "mac" && !macIsSigned) return [];
    return installersIn(release, repository, computer);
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
    module.exports = {
      computerOf,
      installersIn,
      latestRelease,
      offersFor,
      versionOf,
      MAC_IS_SIGNED,
    };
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

  const quiet = (words) =>
    Object.assign(document.createElement("span"), {
      className: "quiet",
      textContent: words,
    });

  // Shows what one product offers, and answers whether there is anything to download.
  function showProduct(product) {
    const place = product.querySelector(".get");
    const { repository, name, store } = product.dataset;
    const answer = answers.get(repository);
    const offers = offersFor(
      { store, repository, release: answer?.release },
      computer,
    );
    if (offers.length)
      place.replaceChildren(
        ...offers.map((offer, at) => {
          const made = link(offer.url, offer.words, at ? "other" : "main");
          const size = offer.size ? `, ${offer.size}` : "";
          made.setAttribute(
            "aria-label",
            `${offer.words}: ${name} for ${NAMES[computer]}${size}`,
          );
          return made;
        }),
      );
    else if (computer === "linux" && !answer) place.replaceChildren();
    else if (computer === "linux" && answer.state === "unknown")
      place.replaceChildren(
        link(`${OWNER}${repository}/releases`, "See on GitHub", "other"),
      );
    else place.replaceChildren(quiet("Coming soon"));
    return offers.length > 0;
  }

  function show() {
    for (const button of document.querySelectorAll("[data-computer]"))
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.computer === computer),
      );
    const ready = products.map(showProduct).includes(true);
    // The steps are only useful when there is something to install.
    for (const part of document.querySelectorAll("[data-for]"))
      part.hidden = !ready || part.dataset.for !== computer;
    const waiting = computer === "linux" && answers.size < products.length;
    const lost =
      computer === "linux" &&
      [...answers.values()].some((answer) => answer.state === "unknown");
    const note = document.getElementById("note");
    if (lost)
      note.textContent =
        "GitHub could not be reached for every product. Try again in a while, or use the links to GitHub.";
    else if (!ready && !waiting)
      note.textContent = `Brightdesk for ${NAMES[computer]} is coming soon.`;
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
