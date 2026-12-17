'use strict';

// How the Files page words the time of a change.
(function exposeRecentWork(root, factory) {
  const view = factory();
  if (typeof module === 'object' && module.exports) module.exports = view;
  if (root) root.BrightdeskRecentWork = view;
})(typeof globalThis === 'object' ? globalThis : this, () => {
  const MINUTE = 60 * 1000;

  function describeTime(changedAt, now = Date.now(), locale = undefined) {
    const minutes = Math.floor((now - changedAt) / MINUTE);
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return minutes === 1 ? '1 minute ago' : `${minutes} minutes ago`;
    const date = new Date(changedAt);
    const time = date.toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' });
    const startOfToday = new Date(now).setHours(0, 0, 0, 0);
    if (changedAt >= startOfToday) return `Today, ${time}`;
    if (changedAt >= new Date(startOfToday).setDate(new Date(startOfToday).getDate() - 1)) return `Yesterday, ${time}`;
    return date.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' });
  }

  return { describeTime };
});
