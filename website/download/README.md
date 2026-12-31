# The download page

One page for the Suite and all ten products. It picks Windows, Mac or Linux by itself, offers the newest official installers, and explains the warning that Windows and macOS show for an unsigned installer.

- `index.html` is the page and `download.js` finds the installers. The icons are the products' own files in `assets/icons` and `src/assets/brand`.
- The only address it asks is GitHub's list of releases for the eleven Brightdesk repositories. It sends nothing about the visitor's work, and it sets no cookies.
- Until a product has a release, the page says so and offers no file.

Build it as one file with `node scripts/build-download-page.js`. The result is `release/download-page/index.html`.

**It is not online.** Building it publishes nothing. It can go online once version 0.1.0 is released and the owner chooses where it should live.
