// Time logic. Everything runs on South African Standard Time (UTC+2, no DST),
// whatever time zone the visitor's device is in.
export const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
export const DAY_NAMES = { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' };
export const DAY_SHORT = { mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun' };
export const WEEK_ORDER = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

const SAST_OFFSET_MIN = 120;

/** A "SAST clock": { date: 'YYYY-MM-DD', day: 'tue', minutes: 0..1439, ms } */
export function sastNow(ms = Date.now()) {
  return sastFromMs(ms);
}

export function sastFromMs(ms) {
  const d = new Date(ms + SAST_OFFSET_MIN * 60000);
  const date = d.toISOString().slice(0, 10);
  return { date, day: DAY_KEYS[d.getUTCDay()], minutes: d.getUTCHours() * 60 + d.getUTCMinutes(), ms };
}

/** Day key for an ISO date (YYYY-MM-DD). */
export function dayOf(date) {
  return DAY_KEYS[new Date(date + 'T12:00:00Z').getUTCDay()];
}

export function addDays(date, n) {
  const d = new Date(date + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function daysBetween(a, b) {
  return Math.round((new Date(b + 'T12:00:00Z') - new Date(a + 'T12:00:00Z')) / 86400000);
}

export function toMinutes(hhmm) {
  if (!hhmm) return null;
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function fmtTime(hhmm) {
  if (!hhmm) return '';
  if (hhmm === '24:00') return 'midnight';
  return hhmm.replace(/^0/, '');
}

export function fmtDate(date, opts = { day: 'numeric', month: 'short' }) {
  if (!date) return '';
  return new Date(date + 'T12:00:00Z').toLocaleDateString('en-ZA', { ...opts, timeZone: 'UTC' });
}

/** Which nth weekday of the month this date is (1-based). */
export function nthOfMonth(date) {
  return Math.ceil(Number(date.slice(8, 10)) / 7);
}

export function runsOnDay(special, day) {
  return special.days.includes('daily') || special.days.includes(day);
}

/**
 * Whether a special applies on a given date, and why not if it doesn't.
 * Returns { ok: boolean, reason?: string }
 */
export function appliesOn(special, date, holidays = {}) {
  const day = dayOf(date);
  if (!runsOnDay(special, day)) return { ok: false, reason: 'not-this-day' };
  if (special.validFrom && date < special.validFrom) return { ok: false, reason: 'not-started' };
  if (special.until && date > special.until) return { ok: false, reason: 'expired' };
  if (special.nth && nthOfMonth(date) !== special.nth) return { ok: false, reason: 'not-this-week' };
  const holiday = holidays[date];
  if (holiday && excludesHolidays(special)) return { ok: false, reason: 'public-holiday', holiday };
  return { ok: true, holiday };
}

export function excludesHolidays(special) {
  return (special.conds || []).some((c) => /public holiday/i.test(c));
}

/** All time windows for a special as minute ranges. A null `from` means "all day". */
export function windows(special) {
  const list = [];
  const push = (from, to) => list.push({ from: from ? toMinutes(from) : 0, to: to ? toMinutes(to) : 24 * 60, allDay: !from && !to, openEnded: !!from && !to });
  push(special.from, special.to);
  if (special.extraWindow) push(special.extraWindow.from, special.extraWindow.to);
  return list.sort((a, b) => a.from - b.from);
}

/**
 * Live status for "today": on-now / later / ended / all-day.
 * `openEnded` windows (e.g. "from 18:00") are treated as running until 23:00.
 */
export function liveStatus(special, now) {
  const ws = windows(special);
  if (ws.length === 1 && ws[0].allDay) return { state: 'allday', label: 'All day' };
  for (const w of ws) {
    const end = w.openEnded ? 23 * 60 : w.to;
    if (now.minutes >= w.from && now.minutes < end) {
      const left = end - now.minutes;
      if (w.openEnded) return { state: 'now', label: 'On now', endsIn: null };
      return { state: left <= 45 ? 'ending' : 'now', label: left <= 45 ? `Ends in ${left} min` : `On now · until ${fmtMin(end)}`, endsIn: left };
    }
  }
  const next = ws.find((w) => w.from > now.minutes);
  if (next) {
    const mins = next.from - now.minutes;
    return { state: 'later', label: mins <= 90 ? `Starts in ${mins} min` : `From ${fmtMin(next.from)}`, startsIn: mins };
  }
  return { state: 'ended', label: 'Finished for today' };
}

export function fmtMin(min) {
  if (min >= 24 * 60) return 'midnight';
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${h}:${String(m).padStart(2, '0')}`;
}

export function timeLabel(special) {
  const ws = [];
  if (!special.from && !special.to) ws.push('All day');
  else if (special.from && !special.to) ws.push(`From ${fmtTime(special.from)}`);
  else if (!special.from && special.to) ws.push(`Until ${fmtTime(special.to)}`);
  else ws.push(`${fmtTime(special.from)}–${fmtTime(special.to)}`);
  if (special.extraWindow) ws.push(`${fmtTime(special.extraWindow.from)}–${fmtTime(special.extraWindow.to)}`);
  return ws.join(' & ');
}

export function daysLabel(special) {
  const d = special.days;
  let base;
  if (d.includes('daily')) base = 'Every day';
  else {
    const sorted = WEEK_ORDER.filter((k) => d.includes(k));
    const key = sorted.join(',');
    if (key === 'mon,tue,wed,thu,fri') base = 'Weekdays';
    else if (key === 'sat,sun') base = 'Weekends';
    else if (sorted.length === 1) base = `${DAY_NAMES[sorted[0]]}s`;
    else {
      // compress consecutive runs: Mon–Thu
      const idx = sorted.map((k) => WEEK_ORDER.indexOf(k));
      const runs = [];
      let start = idx[0];
      let prev = idx[0];
      for (let i = 1; i <= idx.length; i++) {
        if (idx[i] === prev + 1) { prev = idx[i]; continue; }
        runs.push(start === prev ? DAY_SHORT[WEEK_ORDER[start]] : prev - start === 1 ? `${DAY_SHORT[WEEK_ORDER[start]]}, ${DAY_SHORT[WEEK_ORDER[prev]]}` : `${DAY_SHORT[WEEK_ORDER[start]]}–${DAY_SHORT[WEEK_ORDER[prev]]}`);
        start = prev = idx[i];
      }
      base = runs.join(', ');
    }
  }
  if (special.nth) base = `${['', 'First', 'Second', 'Third', 'Fourth', 'Fifth'][special.nth]} ${base.replace(/s$/, '')} of the month`;
  return base;
}

/** Next date (from `from`, inclusive) on which the special applies, within 60 days. */
export function nextDate(special, from, holidays) {
  for (let i = 0; i < 60; i++) {
    const date = addDays(from, i);
    if (appliesOn(special, date, holidays).ok) return date;
  }
  return null;
}
