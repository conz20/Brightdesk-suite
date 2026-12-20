'use strict';

// How the Files page words the time of a change.
(function exposeRecentWork(root, factory) {
  const view = factory();
  if (typeof module === 'object' && module.exports) module.exports = view;
  if (root) root.BrightdeskRecentWork = view;
})(typeof globalThis === 'object' ? globalThis : this, () => {
  const MINUTE = 60 * 1000;

  function describeTime(changedAt, now = Date.now(), locale = undefined, justNow = 'Just now') {
    const minutes = Math.floor((now - changedAt) / MINUTE);
    if (minutes < 1) return justNow;
    if (minutes < 60) return new Intl.RelativeTimeFormat(locale).format(-minutes, 'minute');
    const date = new Date(changedAt);
    const time = date.toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' });
    // The computer knows the words for today and yesterday in every language.
    const day = offset => {
      const word = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(offset, 'day');
      return `${word.charAt(0).toLocaleUpperCase(locale)}${word.slice(1)}, ${time}`;
    };
    const startOfToday = new Date(now).setHours(0, 0, 0, 0);
    if (changedAt >= startOfToday) return day(0);
    if (changedAt >= new Date(startOfToday).setDate(new Date(startOfToday).getDate() - 1)) return day(-1);
    return date.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' });
  }

  return { describeTime };
});
