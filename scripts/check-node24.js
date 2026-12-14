'use strict';

// Exact-match runtime gate. The required version lives only in package.json
// 'engines.node', so a version bump never has to edit this file.

function checkRuntime(expected, actual) {
  if (typeof expected !== 'string' || expected.trim() === '') {
    return {
      ok: false,
      message:
        'package.json "engines.node" is missing, so the required Node.js version is unknown. Add the exact pinned version there.',
    };
  }
  if (actual !== expected) {
    return {
      ok: false,
      message: `Brightdesk requires Node.js ${expected} exactly. Current runtime: v${actual}`,
    };
  }
  return {
    ok: true,
    message: `Brightdesk runtime check passed: Node.js v${actual}`,
  };
}

module.exports = { checkRuntime };

if (require.main === module) {
  const manifest = require('../package.json');
  const result = checkRuntime(
    manifest.engines && manifest.engines.node,
    process.versions.node,
  );
  if (!result.ok) {
    console.error(result.message);
    process.exit(1);
  }
  console.log(result.message);
}
