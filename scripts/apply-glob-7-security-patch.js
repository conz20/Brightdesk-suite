'use strict';

// Apply a narrowly scoped backport for the locked glob 7.2.3 copy.
// Keep the legacy CommonJS API and dependency graph unchanged.
const fs = require('node:fs');
const path = require('node:path');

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
    source.includes('pattern: pattern') &&
    source.includes('amatcher: null') &&
    source.includes('agmatcher: null') &&
    source.includes('Resolve root-relative absolute ignores');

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

  const patchedIgnoreMap = `// Escape literal filesystem metacharacters in a root path before
// composing it with the caller's glob expression.
function escapePath (pattern) {
  var escaped = ''
  for (var i = 0; i < pattern.length; i++) {
    var character = pattern.charAt(i)
    if ('\\\\*?[]{}()!+@'.indexOf(character) !== -1)
      escaped += '\\\\'
    escaped += character
  }
  return escaped
}

// ignore patterns are always in dot:true mode.
function ignoreMap (pattern) {
  var gmatcher = null
  if (pattern.slice(-3) === '/**') {
    var gpattern = pattern.replace(/(\\/\\*\\*)+$/, '')
    gmatcher = new Minimatch(gpattern, { dot: true })
  }

  return {
    matcher: new Minimatch(pattern, { dot: true }),
    gmatcher: gmatcher,
    pattern: pattern,
    amatcher: null,
    agmatcher: null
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

  let updated = source
    .replace(originalIgnoreMap, patchedIgnoreMap)
    .replace(originalIsIgnored, patchedIsIgnored);

  const originalRootSetup = `  self.root = options.root || path.resolve(self.cwd, "/")
  self.root = path.resolve(self.root)
  if (process.platform === "win32")
    self.root = self.root.replace(/\\\\/g, "/")`;

  const patchedRootSetup = `  self.root = options.root || path.resolve(self.cwd, "/")
  self.root = path.resolve(self.root)
  if (process.platform === "win32")
    self.root = self.root.replace(/\\\\/g, "/")

  // Resolve root-relative absolute ignores after self.root is known.
  // Escape the literal root only; retain glob operators in the caller's suffix.
  self.ignore.forEach(function(item) {
    if (item.pattern && (isAbsolute(item.pattern) || item.pattern.charAt(0) === '/')) {
      var normalizedRoot = process.platform === 'win32'
        ? self.root.replace(/\\\\/g, '/')
        : self.root
      if (normalizedRoot.length > 1 && normalizedRoot.charAt(normalizedRoot.length - 1) === '/')
        normalizedRoot = normalizedRoot.slice(0, -1)
      var normalizedPattern = process.platform === 'win32'
        ? item.pattern.replace(/\\\\/g, '/')
        : item.pattern
      var tail = normalizedPattern
      if (normalizedRoot !== '/' &&
          (normalizedPattern === normalizedRoot || normalizedPattern.indexOf(normalizedRoot + '/') === 0)) {
        tail = normalizedPattern.slice(normalizedRoot.length)
      } else if (normalizedRoot !== '/' && normalizedPattern.charAt(0) !== '/') {
        // Drive-qualified Windows paths outside root remain absolute paths.
        tail = normalizedPattern
        normalizedRoot = ''
      }
      if (!tail || (normalizedRoot && normalizedRoot !== '/' && tail.charAt(0) !== '/'))
        tail = '/' + tail
      var escapedRoot = !normalizedRoot || normalizedRoot === '/' ? '' : escapePath(normalizedRoot)
      var absolutePattern = escapedRoot + tail
      item.amatcher = new Minimatch(absolutePattern, { dot: true, allowWindowsEscape: true })
      if (absolutePattern.slice(-3) === '/**') {
        var basePattern = absolutePattern.replace(/(\\/\\*\\*)+$/, '')
        item.agmatcher = new Minimatch(basePattern, { dot: true, allowWindowsEscape: true })
      }
    }
  })`;

  if (!updated.includes(originalRootSetup)) {
    throw new Error('Unexpected glob@7.2.3 root setup; refusing to patch');
  }
  updated = updated.replace(originalRootSetup, patchedRootSetup);

  if (updated === source ||
      !updated.includes('pattern: pattern') ||
      !updated.includes('amatcher: null') ||
      !updated.includes('agmatcher: null') ||
      !updated.includes('Resolve root-relative absolute ignores')) {
    throw new Error('Brightdesk glob security patch did not apply cleanly');
  }

  fs.writeFileSync(commonPath, updated, 'utf8');
}

main();
