'use strict';

(function exposeAppManagerFilter(root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.BrightdeskAppManagerFilter = api;
})(typeof globalThis !== 'undefined' ? globalThis : null, function createAppManagerFilter() {
  const SUPPORTED_SORTS = new Set(['default', 'name-asc', 'name-desc', 'in-suite-first', 'installed-first', 'updates-first']);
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

  function sortAppCatalogue(products, {
    sort = 'default',
    suiteProductIds = [],
    installations = {},
    updateAvailableIds = []
  } = {}) {
    if (!Array.isArray(products) || !SUPPORTED_SORTS.has(sort)) return [];
    const suiteIds = new Set(Array.isArray(suiteProductIds) ? suiteProductIds : []);
    const updates = new Set(Array.isArray(updateAvailableIds) ? updateAvailableIds : []);
    const installationRecords = installations && typeof installations === 'object'
      ? installations
      : {};

    return products
      .map((product, index) => ({ product, index }))
      .sort((left, right) => {
        const leftProduct = left.product;
        const rightProduct = right.product;
        let order = 0;
        if (sort === 'name-asc' || sort === 'name-desc') {
          const leftName = String(leftProduct?.name ?? leftProduct?.id ?? '');
          const rightName = String(rightProduct?.name ?? rightProduct?.id ?? '');
          order = leftName.localeCompare(rightName, undefined, { sensitivity: 'base', numeric: true });
          if (sort === 'name-desc') order *= -1;
        } else if (sort === 'in-suite-first') {
          order = Number(suiteIds.has(rightProduct?.id)) - Number(suiteIds.has(leftProduct?.id));
        } else if (sort === 'installed-first') {
          order = Number(installationRecords[rightProduct?.id]?.installed === true)
            - Number(installationRecords[leftProduct?.id]?.installed === true);
        } else if (sort === 'updates-first') {
          order = Number(updates.has(rightProduct?.id)) - Number(updates.has(leftProduct?.id));
        }
        return order || left.index - right.index;
      })
      .map(entry => entry.product);
  }

  function getAppManagerViewState({ view = 'manager', query = '', filter = 'all', sort = 'default', layout = 'grid' } = {}) {
    const homeView = view === 'home';
    return Object.freeze({
      query: homeView ? '' : String(query),
      filter: homeView ? 'all' : filter,
      sort: homeView ? 'default' : sort,
      layout: !homeView && layout === 'list' ? 'list' : 'grid',
      controlsVisible: !homeView
    });
  }

  function stableVersion(value) {
    return typeof value === 'string'
      && /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(value);
  }

  function getAppManagerVersionLabels({
    suiteVersion,
    installation = null,
    updateAvailable = false,
    latestVersion = null
  } = {}) {
    const suite = stableVersion(suiteVersion)
      ? `Included with Suite · v${suiteVersion}`
      : 'Included with Suite';
    const installed = installation?.installed === true
      ? (stableVersion(installation.version)
        ? `Installed on this device · v${installation.version}`
        : 'Installed on this device · version unknown')
      : null;
    const update = updateAvailable === true
      && installation?.installed === true
      && stableVersion(installation.version)
      ? (stableVersion(latestVersion)
        ? `Update available · v${latestVersion}`
        : 'Update available')
      : null;

    return Object.freeze({ suite, installed, update });
  }

  return Object.freeze({ filterAppCatalogue, sortAppCatalogue, getAppManagerVersionLabels, getAppManagerViewState });
});
