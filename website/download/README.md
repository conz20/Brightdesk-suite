# The download page

One page for the Suite and all ten products, for Windows, Mac and Linux.

**The rule (owner, 1 January 2027):** a customer downloads it, installs it and uses it. The page never offers a file that Windows or macOS would stop, and never asks anyone to change a security setting. Until a product can be installed that way, it says "Coming soon".

Brightdesk is never in the Microsoft Store or the Apple App Store (owner, 1 January 2027). Every download is the product's own installer from its official release on GitHub.

| Computer | File | When `OPENS_CLEANLY` in `download.js` may be switched on |
| --- | --- | --- |
| Windows | .exe | The installers are signed, and one has opened with no warning on a real computer |
| Mac | .dmg | Apple has notarised the installers, and one has opened with no warning on a real Mac |
| Linux | .deb or AppImage | Already on, because Linux shows no such warning |

The icons are the products' own files in `assets/icons` and `src/assets/brand`. The only address the page asks is GitHub's list of releases for the eleven Brightdesk repositories. It sets no cookies.

Build it as one file with `node scripts/build-download-page.js`. The result is `release/download-page/index.html`.

**It is not online.** Building it publishes nothing.
