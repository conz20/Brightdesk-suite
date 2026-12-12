'use strict';

(function exposeAppManagerFilter(root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.BrightdeskAppManagerFilter = api;
})(typeof globalThis !== 'undefined' ? globalThis : null, function createAppManagerFilter() {
  const SUPPORTED_FILTERS = new Set([
    'all',
    'in-suite',
    'standalone-installed',
    'updates-available',
    'not-installed',
    'unknown'
  ]);

  function filterAppCatalogue(products, {
    query = '',
    filter = 'all',
    suiteProductIds = [],
    installations = {},
    updateAvailableIds = []
  } = {}) {
    if (!Array.isArray(products) || !SUPPORTED_FILTERS.has(filter)) return [];

    const normalisedQuery = String(query).trim().toLowerCase();
    const suiteIds = new Set(Array.isArray(suiteProductIds) ? suiteProductIds : []);
    const updates = new Set(Array.isArray(updateAvailableIds) ? updateAvailableIds : []);
    const installationRecords = installations && typeof installations === 'object'
      ? installations
      : {};

    return products.filter(product => {
      if (!product || typeof product.id !== 'string') return false;

      if (normalisedQuery) {
        const searchableText = [product.name, product.subtitle, product.description]
          .filter(value => typeof value === 'string')
          .join(' ')
          .toLowerCase();
        if (!searchableText.includes(normalisedQuery)) return false;
      }

      const installationState = installationRecords[product.id]?.installed;
      switch (filter) {
        case 'all':
          return true;
        case 'in-suite':
          return suiteIds.has(product.id);
        case 'standalone-installed':
          return installationState === true;
        case 'updates-available':
          return installationState === true && updates.has(product.id);
        case 'not-installed':
          return installationState === false;
        case 'unknown':
          return installationState !== true && installationState !== false;
        default:
          return false;
      }
    });
  }

  return Object.freeze({ filterAppCatalogue });
});
