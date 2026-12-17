"use strict";

// The rules for telling a person about updates. "pending" is { suite: version or null, products: { id: version } }.
(function exposeUpdateNotices(root, factory) {
  const notices = factory();
  if (typeof module === "object" && module.exports) module.exports = notices;
  if (root) root.BrightdeskUpdateNotices = notices;
})(typeof globalThis === "object" ? globalThis : this, () => {
  function isNewerVersion(candidate, current) {
    const [left, right] = [candidate, current].map((version) =>
      String(version).split(".").map(Number),
    );
    const index = left.findIndex((part, position) => part !== right[position]);
    return index >= 0 && left[index] > right[index];
  }

  function listUpdates({ suite, products }) {
    return [...(suite ? [["suite", suite]] : []), ...Object.entries(products)];
  }

  // One key for each version, so that saying no to 0.2.0 says nothing about 0.3.0.
  function updateKeys(pending) {
    return listUpdates(pending).map(([id, version]) => `${id}@${version}`);
  }

  function keepNewer(pending, installed) {
    const newer = ([id, version]) =>
      Boolean(installed[id]) && isNewerVersion(version, installed[id]);
    return {
      suite:
        pending.suite && newer(["suite", pending.suite]) ? pending.suite : null,
      products: Object.fromEntries(
        Object.entries(pending.products).filter(newer),
      ),
    };
  }

  function findCompleted(previous, installed) {
    return Object.entries(installed).filter(
      ([id, version]) =>
        version && previous[id] && isNewerVersion(version, previous[id]),
    );
  }

  return { isNewerVersion, listUpdates, updateKeys, keepNewer, findCompleted };
});
