'use strict';

const { contextBridge, ipcRenderer } = require('electron');

const launchArgument = process.argv.find(argument => argument.startsWith('--brightdesk-app='));
const launchAppId = launchArgument ? launchArgument.slice('--brightdesk-app='.length) : null;
const suiteLaunchedProduct = process.argv.includes('--brightdesk-suite-window=1');
const supportedApps = new Set([
  'pages',
  'sheets',
  'slides',
  'notes',
  'database',
  'forms',
  'lists',
  'planner',
  'todo',
  'loop'
]);

contextBridge.exposeInMainWorld('brightdesk', {
  launchAppId: supportedApps.has(launchAppId) ? launchAppId : null,
  suiteLaunchedProduct,
  openApplication: (applicationId) => ipcRenderer.invoke('apps:open', applicationId),
  listProducts: () => ipcRenderer.invoke('products:list'),
  listRecentWork: () => ipcRenderer.invoke('recent-work:list'),
  findUpdates: (reason) => ipcRenderer.invoke('updates:find', reason),
  declineSuiteUpdate: (version) => ipcRenderer.invoke('updates:decline-suite', version),
  getSuiteUpdate: () => ipcRenderer.invoke('updates:get-suite'),
  getProduct: (applicationId) => ipcRenderer.invoke('products:get', applicationId),
  cancelProduct: (applicationId) => ipcRenderer.invoke('products:cancel', applicationId),
  openInstaller: (applicationId) => ipcRenderer.invoke('products:open-installer', applicationId),
  onProductProgress(callback) {
    if (typeof callback !== 'function') throw new TypeError('A progress callback is required.');
    const listener = (_event, progress) => callback(progress);
    ipcRenderer.on('products:progress', listener);
    return () => ipcRenderer.removeListener('products:progress', listener);
  },
  uninstallProduct: (applicationId, language) => ipcRenderer.invoke('products:uninstall', applicationId, language),
  platform: process.platform,
  appearance: ipcRenderer.sendSync('appearance:current'),
  setAppearance: (value) => ipcRenderer.invoke('appearance:set', value),
  version: ipcRenderer.sendSync('app:version-sync'),
  getVersion: () => ipcRenderer.invoke('app:version'),
  openVoiceConversion: () => ipcRenderer.invoke('brightdesk:voice-conversion:open-manager'),
  getNativeEngineInfo: () => ipcRenderer.invoke('native:engine-info'),
  chunkSource: (source, maxBytes) => ipcRenderer.invoke('native:chunk-source', source, maxBytes),
  analyzeSource: (source) => ipcRenderer.invoke('native:analyze-source', source),
  normalizeEmbedding: (values) => ipcRenderer.invoke('native:normalize-embedding', values),
  cosineSimilarity: (left, right) => ipcRenderer.invoke('native:cosine-similarity', left, right),
  rankEmbeddings: (query, candidates, limit) => ipcRenderer.invoke('native:rank-embeddings', query, candidates, limit),
  openFile: () => ipcRenderer.invoke('file:open'),
  exportFile: (payload) => ipcRenderer.invoke('file:export', payload),
  saveProject: (project) => ipcRenderer.invoke('project:save', project),
  loadProject: () => ipcRenderer.invoke('project:open'),
  exportPdf: (payload) => ipcRenderer.invoke('file:pdf', payload),
  armSpeechMicrophone: () => {
    if (typeof window === 'undefined' || window.navigator?.userActivation?.isActive !== true) {
      return Promise.reject(new Error('Start dictation from a direct user action.'));
    }
    return ipcRenderer.invoke('speech:arm-microphone');
  },
  disarmSpeechMicrophone: () => ipcRenderer.invoke('speech:disarm-microphone'),
  readDocxSourceModel: sourceId => ipcRenderer.invoke('docx:read-source-model', sourceId),
  bindDocxSourceParagraphs: (sourceId, projection) => ipcRenderer.invoke('docx:bind-source-paragraphs', { sourceId, projection }),
  listRecoveries: () => ipcRenderer.invoke('recovery:list'),
  saveRecovery: snapshot => ipcRenderer.invoke('recovery:save', snapshot),
  readRecovery: id => ipcRenderer.invoke('recovery:read', id),
  deleteRecovery: id => ipcRenderer.invoke('recovery:delete', id),
  startPresentation: payload => ipcRenderer.invoke('presentation:start', payload),
  onPresentationEnded(callback) {
    if (typeof callback !== 'function') return () => {};
    const listener = (_event, result) => callback(result);
    ipcRenderer.on('presentation:ended', listener);
    return () => ipcRenderer.removeListener('presentation:ended', listener);
  },
  downloadDesktopInstaller: productId => ipcRenderer.invoke('downloads:desktop-installer', productId),
  checkForUpdates: () => ipcRenderer.invoke('updates:check'),
  downloadUpdate: () => ipcRenderer.invoke('updates:download'),
  installUpdate: () => ipcRenderer.invoke('updates:install'),
  getUpdateSettings: () => ipcRenderer.invoke('updates:settings'),
  setUpdateSettings: (settings) => ipcRenderer.invoke('updates:set-settings', settings),
  onUpdateState: (callback) => ipcRenderer.on('updates:state', (_event, value) => callback(value)),
  listLanguagePacks: () => ipcRenderer.invoke('languages:list'),
  installLanguagePack: (code) => ipcRenderer.invoke('languages:install', code),
  setProofingLanguage: (code) => ipcRenderer.invoke('languages:set-proofing', code),
  listDictionaries: () => ipcRenderer.invoke('dictionaries:list'),
  listDictionaryCatalogue: () => ipcRenderer.invoke('dictionaries:catalog'),
  installCatalogueDictionary: (id) => ipcRenderer.invoke('dictionaries:install-catalog', id),
  checkSpelling: (payload) => ipcRenderer.invoke('dictionaries:check', payload)
});
