'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createPresentationManager } = require('../src/presentation-manager');

test('presentation manager requires the current Decks source and Electron adapters', () => {
  assert.throws(() => createPresentationManager({}), /requires Electron/);
});

test('presentation manager only accepts sender windows that it owns', () => {
  const manager = createPresentationManager({
    BrowserWindow: function BrowserWindow() {},
    screen: { getPrimaryDisplay: () => ({ id: 1, bounds: { x: 0, y: 0, width: 1000, height: 700 } }), getAllDisplays: () => [{ id: 1, bounds: { x: 0, y: 0, width: 1000, height: 700 } }] },
    sourceRoot: '/suite/03-Brightdesk-Decks/src',
    session: {
      preparePresentation: value => value,
      prepareAudiencePresentation: value => value,
      applyPresentationControl: () => 0
    }
  });
  assert.equal(manager.isPresentationSender({ isDestroyed: () => false }), false);
  assert.equal(manager.end({ isDestroyed: () => false }), false);
});
