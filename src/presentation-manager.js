'use strict';

function createPresentationManager({ BrowserWindow, screen, sourceRoot, session }) {
  if (!BrowserWindow || !screen || !sourceRoot || !session) {
    throw new TypeError('Presentation manager requires Electron window, display and Decks session adapters.');
  }

  let presenterWindow = null;
  let audienceWindow = null;
  let ownerWindow = null;
  let presentationState = null;
  let sessionId = 0;
  let closing = false;
  const presentationSenders = new WeakSet();

  function isPresentationSender(webContents) {
    return Boolean(webContents && presentationSenders.has(webContents) && !webContents.isDestroyed());
  }

  function broadcast() {
    if (!presentationState) return;
    const snapshot = structuredClone(presentationState);
    if (presenterWindow && !presenterWindow.isDestroyed()) {
      presenterWindow.webContents.send('presentation:update', snapshot);
    }
    if (audienceWindow && !audienceWindow.isDestroyed()) {
      audienceWindow.webContents.send('presentation:update', session.prepareAudiencePresentation(snapshot));
    }
  }

  function finish() {
    if (closing || !presentationState) return;
    closing = true;
    const current = presentationState.current;
    presentationState = null;
    sessionId += 1;
    const presenter = presenterWindow;
    const audience = audienceWindow;
    const owner = ownerWindow;
    presenterWindow = null;
    audienceWindow = null;
    ownerWindow = null;
    for (const window of [presenter, audience]) {
      if (window && !window.isDestroyed()) window.close();
    }
    if (owner && !owner.isDestroyed()) {
      owner.show();
      owner.focus();
      owner.webContents.send('presentation:ended', { current });
    }
  }

  function attachLifecycle(window, currentSessionId) {
    presentationSenders.add(window.webContents);
    window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    window.webContents.on('will-navigate', event => event.preventDefault());
    window.on('closed', () => {
      if (presenterWindow === window) presenterWindow = null;
      if (audienceWindow === window) audienceWindow = null;
      if (sessionId === currentSessionId && !closing && presentationState) finish();
    });
  }

  async function createWindows(snapshot, currentSessionId, owner) {
    const primary = screen.getPrimaryDisplay();
    const displays = screen.getAllDisplays();
    const audienceDisplay = displays.find(display => display.id !== primary.id) || null;
    let presenterBounds;
    let audienceBounds;

    if (audienceDisplay) {
      const p = primary.bounds;
      const a = audienceDisplay.bounds;
      const width = Math.min(1100, Math.max(620, Math.round(p.width * 0.78)));
      const height = Math.min(900, Math.max(560, Math.round(p.height * 0.88)));
      presenterBounds = {
        x: p.x + Math.round((p.width - width) / 2),
        y: p.y + Math.round((p.height - height) / 2),
        width,
        height
      };
      audienceBounds = { x: a.x, y: a.y, width: a.width, height: a.height };
    } else {
      const p = primary.bounds;
      const split = Math.floor(p.width / 2);
      presenterBounds = { x: p.x, y: p.y, width: split, height: p.height };
      audienceBounds = { x: p.x + split, y: p.y, width: p.width - split, height: p.height };
    }

    presenterWindow = new BrowserWindow({
      x: presenterBounds.x, y: presenterBounds.y,
      width: presenterBounds.width, height: presenterBounds.height,
      minWidth: 440, minHeight: 520,
      title: 'Brightdesk Decks — Presenter View',
      backgroundColor: '#171923',
      autoHideMenuBar: true,
      show: false,
      webPreferences: {
        preload: require('node:path').join(sourceRoot, 'presenter-preload.js'),
        partition: 'persist:brightdesk-slides',
        contextIsolation: true, nodeIntegration: false, sandbox: true
      }
    });
    audienceWindow = new BrowserWindow({
      x: audienceBounds.x, y: audienceBounds.y,
      width: audienceBounds.width, height: audienceBounds.height,
      minWidth: 360, minHeight: 260,
      title: 'Brightdesk Decks — Slide Show',
      backgroundColor: '#0b0c13',
      autoHideMenuBar: true,
      show: false,
      webPreferences: {
        preload: require('node:path').join(sourceRoot, 'audience-preload.js'),
        partition: 'persist:brightdesk-slides',
        contextIsolation: true, nodeIntegration: false, sandbox: true
      }
    });

    const presenter = presenterWindow;
    const audience = audienceWindow;
    attachLifecycle(presenter, currentSessionId);
    attachLifecycle(audience, currentSessionId);
    if (owner && !owner.isDestroyed()) {
      owner.once('closed', () => {
        if (sessionId === currentSessionId && presentationState) finish();
      });
    }
    await Promise.all([
      presenter.loadFile(require('node:path').join(sourceRoot, 'presenter.html')),
      audience.loadFile(require('node:path').join(sourceRoot, 'audience.html'))
    ]);
    if (!presentationState || presenter.isDestroyed() || audience.isDestroyed()) {
      throw new Error('The presentation windows could not be started.');
    }
    presenter.webContents.send('presentation:init', structuredClone(snapshot));
    audience.webContents.send('presentation:init', session.prepareAudiencePresentation(snapshot));
    presenter.show();
    audience.show();
    if (audienceDisplay) audience.setFullScreen(true);
    if (owner && !owner.isDestroyed()) owner.hide();
    presenter.focus();
    return { ok: true, displayMode: audienceDisplay ? 'extended-display' : 'side-by-side' };
  }

  async function start(owner, payload) {
    const snapshot = session.preparePresentation(payload);
    if (presentationState) {
      return {
        ok: true,
        alreadyRunning: true,
        displayMode: audienceWindow && !audienceWindow.isDestroyed() && audienceWindow.isFullScreen()
          ? 'extended-display'
          : 'side-by-side'
      };
    }
    closing = false;
    const currentSessionId = ++sessionId;
    presentationState = snapshot;
    ownerWindow = owner;
    try {
      return await createWindows(snapshot, currentSessionId, owner);
    } catch (error) {
      if (sessionId === currentSessionId) finish();
      throw error;
    }
  }

  function control(sender, value) {
    if (!isPresentationSender(sender) || !presentationState) return false;
    try {
      presentationState.current = session.applyPresentationControl(
        presentationState.current,
        presentationState.slides.length,
        value
      );
      broadcast();
      return true;
    } catch {
      return false;
    }
  }

  function end(sender) {
    if (!isPresentationSender(sender)) return false;
    finish();
    return true;
  }

  return Object.freeze({ start, control, end, isPresentationSender });
}

module.exports = { createPresentationManager };
