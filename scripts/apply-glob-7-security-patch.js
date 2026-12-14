'use strict';

// Apply a narrowly scoped backport for the locked glob 7.2.3 copy.
// Keep the legacy CommonJS API and dependency graph unchanged.
const fs = require('node:fs');
const path = require('node:path');

function escapePath(pattern) {
  let escaped = '';
  for (const character of pattern) {
    if ('*?[]{}()!+@'.includes(character)) {
      escaped += '\\';
    }
    escaped += character;
  }
  return escaped;
}

function main() {
  const globEntry = require.resolve('glob');
  const globDirectory = path.dirname(globEntry);
  const packageJsonPath = path.join(globDirectory, 'package.json');
  const packageMetadata = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));

  if (packageMetadata.version !== '7.2.3') {
    throw new Error(
      `Brightdesk glob security patch expects glob@7.2.3; found ${packageMetadata.version}`
    );
  }

  const commonPath = path.join(globDirectory, 'common.js');
  const source = fs.readFileSync(commonPath, 'utf8');
  const alreadyPatched =
    source.includes('function escapePath (pattern)') &&
    source.includes('amatcher: amatcher') &&
    source.includes('agmatcher: agmatcher');

  if (alreadyPatched) {
    return;
  }

  if (source.includes('function escapePath (pattern)') ||
      source.includes('amatcher: amatcher') ||
      source.includes('agmatcher: agmatcher')) {
    throw new Error('Brightdesk glob security patch is only partially applied');
  }

  const originalIgnoreMap = `// ignore patterns are always in dot:true mode.
function ignoreMap (pattern) {
  var gmatcher = null
  if (pattern.slice(-3) === '/**') {
    var gpattern = pattern.replace(/(\\/\\*\\*)+$/, '')
    gmatcher = new Minimatch(gpattern, { dot: true })
  }

  return {
    matcher: new Minimatch(pattern, { dot: true }),
    gmatcher: gmatcher
  }
}`;

  const patchedIgnoreMap = `// Escape glob metacharacters in a literal absolute filesystem path.
function escapePath (pattern) {
  var escaped = ''
  for (var i = 0; i < pattern.length; i++) {
    var character = pattern.charAt(i)
    if ('*?[]{}()!+@'.indexOf(character) !== -1)
      escaped += '\\\\'
    escaped += character
  }
  return escaped
}

// ignore patterns are always in dot:true mode.
function ignoreMap (pattern) {
  var gmatcher = null
  var amatcher = null
  var agmatcher = null
  if (pattern.slice(-3) === '/**') {
    var gpattern = pattern.replace(/(\\/\\*\\*)+$/, '')
    gmatcher = new Minimatch(gpattern, { dot: true })
  }

  // Absolute ignores must also be checked against absolute candidates.
  // Escape literal filesystem metacharacters so braces/brackets in directory
  // names cannot turn the ignore into a different glob expression.
  if (isAbsolute(pattern)) {
    var apattern = pattern.replace(/\\\\/g, '/')
    if (apattern.slice(-3) === '/**') {
      var agpattern = apattern.replace(/(\\/\\*\\*)+$/, '')
      agmatcher = new Minimatch(escapePath(agpattern), { dot: true })
      amatcher = new Minimatch(escapePath(agpattern) + '/**', { dot: true })
    } else {
      amatcher = new Minimatch(escapePath(apattern), { dot: true })
    }
  }

  return {
    matcher: new Minimatch(pattern, { dot: true }),
    gmatcher: gmatcher,
    amatcher: amatcher,
    agmatcher: agmatcher
  }
}`;

  const originalIsIgnored = `function isIgnored (self, path) {
  if (!self.ignore.length)
    return false

  return self.ignore.some(function(item) {
    return item.matcher.match(path) || !!(item.gmatcher && item.gmatcher.match(path))
  })
}

function childrenIgnored (self, path) {
  if (!self.ignore.length)
    return false

  return self.ignore.some(function(item) {
    return !!(item.gmatcher && item.gmatcher.match(path))
  })
}`;

  const patchedIsIgnored = `function absoluteCandidate (self, candidate) {
  var absolute = isAbsolute(candidate) ? candidate : makeAbs(self, candidate)
  if (process.platform === 'win32')
    absolute = absolute.replace(/\\\\/g, '/')
  return absolute
}

function isIgnored (self, path) {
  if (!self.ignore.length)
    return false

  var absolute = absoluteCandidate(self, path)
  return self.ignore.some(function(item) {
    return item.matcher.match(path) ||
      !!(item.gmatcher && item.gmatcher.match(path)) ||
      !!(item.amatcher && item.amatcher.match(absolute))
  })
}

function childrenIgnored (self, path) {
  if (!self.ignore.length)
    return false

  var absolute = absoluteCandidate(self, path)
  return self.ignore.some(function(item) {
    return !!(item.gmatcher && item.gmatcher.match(path)) ||
      !!(item.agmatcher && item.agmatcher.match(absolute))
  })
}`;

  if (!source.includes(originalIgnoreMap)) {
    throw new Error('Unexpected glob@7.2.3 common.js ignoreMap source; refusing to patch');
  }
  if (!source.includes(originalIsIgnored)) {
    throw new Error('Unexpected glob@7.2.3 common.js ignore matcher source; refusing to patch');
  }

  const updated = source
    .replace(originalIgnoreMap, patchedIgnoreMap)
    .replace(originalIsIgnored, patchedIsIgnored);

  if (updated === source ||
      !updated.includes('amatcher: amatcher') ||
      !updated.includes('agmatcher: agmatcher')) {
    throw new Error('Brightdesk glob security patch did not apply cleanly');
  }

  fs.writeFileSync(commonPath, updated, 'utf8');
}

main();
