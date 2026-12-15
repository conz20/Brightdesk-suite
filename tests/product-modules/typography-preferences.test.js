'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');

const forms = require('../../src/forms-typography');
const planner = require('../../src/planner-typography');
const database = require('../../src/database-typography');
const workspace = require('../../src/workspace-typography');

test('Forms typography keeps a valid font family on the selected form', () => {
  const original = { id: 'f-1', title: 'Feedback' };
  const selected = forms.setFormFontFamily(original, 'Roboto');
  assert.equal(forms.getFormFontFamily(selected), 'Roboto');
  assert.equal(original.fontFamily, undefined);
  assert.equal(forms.getFormFontFamily(forms.setFormFontFamily(selected, 'Not a font')), null);
  assert.equal(forms.fontFamilyStack('Roboto'), '"Roboto", "Inter", system-ui, sans-serif');
});

test('Planner typography stores its preference on the plan, not the task records', () => {
  const original = { id: 'p-1', title: 'Launch', tasks: [{ id: 't-1' }] };
  const selected = planner.setPlanFontFamily(original, 'Playfair Display');
  assert.equal(planner.getPlanFontFamily(selected), 'Playfair Display');
  assert.equal(original.fontFamily, undefined);
  assert.equal(selected.tasks, original.tasks);
  assert.equal(planner.getPlanFontFamily(planner.setPlanFontFamily(selected, 'Invalid')), null);
});

test('Database typography stores a validated family on the local database object', () => {
  const original = { name: 'Contacts', tables: [] };
  const selected = database.setDatabaseFontFamily(original, 'IBM Plex Sans');
  assert.equal(database.getDatabaseFontFamily(selected), 'IBM Plex Sans');
  assert.equal(original.fontFamily, undefined);
  assert.equal(database.getDatabaseFontFamily(database.setDatabaseFontFamily(selected, 'Unknown')), null);
});

test('Workspace typography stores the preference on an individual page', () => {
  const original = { id: 'page-1', title: 'Notes', blocks: [] };
  const selected = workspace.setPageFontFamily(original, 'Geist Mono');
  assert.equal(workspace.getPageFontFamily(selected), 'Geist Mono');
  assert.equal(original.fontFamily, undefined);
  assert.equal(workspace.getPageFontFamily(workspace.setPageFontFamily(selected, 'Invalid')), null);
});
