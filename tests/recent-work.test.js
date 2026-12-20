'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { FOLDER, MAX_SHOWN, readRecentWork } = require('../src/recent-work-store');
const { describeTime } = require('../src/recent-work-view');

test('work from all programs is put together with the newest first', async () => {
  const appData = fs.mkdtempSync(path.join(os.tmpdir(), 'brightdesk-suite-recent-'));
  const folder = path.join(appData, FOLDER);
  const write = (id, content) => fs.writeFileSync(path.join(folder, `${id}.json`), content);
  try {
    assert.deepEqual(await readRecentWork(appData, ['pages', 'notes']), [], 'no list yet');
    fs.mkdirSync(folder);
    write('pages', JSON.stringify({ work: [{ id: 'pages', title: 'Letter', changedAt: 20, extra: 'x' }] }));
    write('notes', JSON.stringify({ work: [{ id: 'n2', title: 'Ideas', changedAt: 30 }, { id: 'n1', title: 'Old', changedAt: 10 }, { id: 'n0', title: 'No time' }] }));
    write('sheets', 'damaged');
    assert.deepEqual(await readRecentWork(appData, ['pages', 'sheets', 'notes']), [
      { productId: 'notes', id: 'n2', title: 'Ideas', changedAt: 30 },
      { productId: 'pages', id: 'pages', title: 'Letter', changedAt: 20 },
      { productId: 'notes', id: 'n1', title: 'Old', changedAt: 10 }
    ]);
    write('notes', JSON.stringify({ work: Array.from({ length: 20 }, (_, index) => ({ id: `n${index}`, title: 'Note', changedAt: 100 + index })) }));
    const shown = await readRecentWork(appData, ['pages', 'notes']);
    assert.equal(shown.length, MAX_SHOWN);
    assert.equal(shown[0].id, 'n19');
  } finally {
    fs.rmSync(appData, { recursive: true, force: true });
  }
});

test('times are worded the way people say them', () => {
  const now = new Date(2026, 11, 18, 10, 0, 0).getTime();
  const at = (...parts) => describeTime(new Date(...parts).getTime(), now, 'en-AU');
  assert.equal(describeTime(now, now), 'Just now');
  assert.equal(describeTime(now + 5000, now), 'Just now', 'a clock that was moved back');
  assert.equal(at(2026, 11, 18, 9, 59), '1 minute ago');
  assert.equal(at(2026, 11, 18, 9, 1), '59 minutes ago');
  assert.match(at(2026, 11, 18, 9, 0), /^Today, 9:00/);
  assert.match(at(2026, 11, 18, 0, 0), /^Today, 12:00/);
  assert.match(at(2026, 11, 17, 23, 59), /^Yesterday, 11:59/);
  assert.match(at(2026, 11, 17, 0, 0), /^Yesterday, /);
  assert.equal(at(2026, 11, 16, 23, 59), '16 December 2026');
});
