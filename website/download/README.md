# The download page

One page for the Suite and all ten products, for Windows, Mac and Linux.

**The rule (owner, 1 January 2027):** a customer downloads it, installs it and uses it. The page never offers a file that Windows or macOS would stop, and never asks anyone to change a security setting. Until a product can be installed that way, it says "Coming soon".

| Computer | Where it comes from | What switches it on |
| --- | --- | --- |
| Windows | Microsoft Store, which signs the program at no cost | The product's Store number in `data-store` in `index.html` |
| Mac | The .dmg in the product's release | `MAC_IS_SIGNED` in `download.js`, only after Apple has notarised the installers and one has opened cleanly on a real Mac |
| Linux | The .deb or AppImage in the product's release | The release itself |

The icons are the products' own files in `assets/icons` and `src/assets/brand`. The only address the page asks is GitHub's list of releases for the eleven Brightdesk repositories. It sets no cookies.

Build it as one file with `node scripts/build-download-page.js`. The result is `release/download-page/index.html`.

**It is not online.** Building it publishes nothing.
