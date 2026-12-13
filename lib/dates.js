// All calendar days are "YYYY-MM-DD" strings; arithmetic is done in UTC so it never shifts.
export const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const toDate = (key) => new Date(`${key}T00:00:00Z`);
const toKey = (date) => date.toISOString().slice(0, 10);

export function isDayKey(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
    && !Number.isNaN(toDate(value).getTime()) && toKey(toDate(value)) === value;
}

export function addDays(key, n) {
  const d = toDate(key);
  d.setUTCDate(d.getUTCDate() + n);
  return toKey(d);
}

export function diffDays(from, to) {
  return Math.round((toDate(to) - toDate(from)) / 86400000);
}

/** Monday = 0 ... Sunday = 6 */
export const weekday = (key) => (toDate(key).getUTCDay() + 6) % 7;
export const weekStart = (key) => addDays(key, -weekday(key));
export const weekDays = (start) => Array.from({ length: 7 }, (_, i) => addDays(start, i));

function parts(timeZone, now) {
  const format = (tz) => new Intl.DateTimeFormat('en-CA', {
    timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(now);
  let list;
  try { list = format(timeZone); } catch { list = format('UTC'); }
  return Object.fromEntries(list.map((p) => [p.type, p.value]));
}

export function todayKey(timeZone = 'UTC', now = new Date()) {
  const p = parts(timeZone, now);
  return `${p.year}-${p.month}-${p.day}`;
}

export function nowTime(timeZone = 'UTC', now = new Date()) {
  const p = parts(timeZone, now);
  return `${p.hour}:${p.minute}`;
}

export function formatDay(key, options = { weekday: 'long', day: 'numeric', month: 'long' }) {
  return new Intl.DateTimeFormat('en-GB', { ...options, timeZone: 'UTC' }).format(toDate(key));
}
