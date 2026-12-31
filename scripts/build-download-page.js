"use strict";
// Packs website/download/ into one file, with the products' own icons exactly as they are in assets/.
// Usage: node scripts/build-download-page.js [file to write]
// It publishes nothing: see website/download/README.md.
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const from = path.join(root, "website", "download");

function buildDownloadPage() {
  const script = fs.readFileSync(path.join(from, "download.js"), "utf8");
  return fs
    .readFileSync(path.join(from, "index.html"), "utf8")
    .replace(/(src|href)="([^"]+\.svg)"/g, (_all, kind, file) => {
      const picture = fs.readFileSync(path.join(from, file));
      return `${kind}="data:image/svg+xml;base64,${picture.toString("base64")}"`;
    })
    .replace(
      '<script src="download.js"></script>',
      () => `<script>\n${script}</script>`,
    );
}

if (require.main === module) {
  const target = path.resolve(
    process.argv[2] ||
      path.join(root, "release", "download-page", "index.html"),
  );
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, buildDownloadPage());
  console.log(`The download page is in ${target}`);
}

module.exports = { buildDownloadPage };
