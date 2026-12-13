import { addDays, weekday, weekStart } from './dates.js';

export const COUNTED = ['done', 'minimum'];
const MAX_FREEZES = 2;
const DAYS_PER_FREEZE = 7;

/**
 * Status of a single day.
 *  counted - every must-do action done (at least the minimum version)
 *  paused  - rest day or sick/travel day
 *  neutral - nothing was required
 *  open    - today, still in progress
 *  missed  - a past day with an unfinished must-do
 */
export function dayStatus({ date, actions, today, restDays = [], pausedDates = new Set() }) {
  const must = actions.filter((a) => a.priority === 'must');
  if (must.length && must.every((a) => COUNTED.includes(a.status))) return 'counted';
  if (pausedDates.has(date) || restDays.includes(weekday(date))) return 'paused';
  if (!must.length) return 'neutral';
  return date >= today ? 'open' : 'missed';
}

export function groupByDate(actions) {
  const map = new Map();
  for (const a of actions) {
    if (!map.has(a.date)) map.set(a.date, []);
    map.get(a.date).push(a);
  }
  return map;
}

/** Streaks and freezes are derived from history, so editing a past check-in stays consistent. */
export function computeStreaks({ actions, today, restDays = [], pausedDates = new Set() }) {
  const byDate = groupByDate(actions);
  const first = [...byDate.keys()].sort()[0];
  const result = { current: 0, best: 0, freezes: 0, weekly: 0, frozenDates: [], statuses: new Map() };
  if (!first) return result;

  let towardsFreeze = 0;
  for (let date = first; date <= today; date = addDays(date, 1)) {
    let status = dayStatus({ date, actions: byDate.get(date) ?? [], today, restDays, pausedDates });
    if (status === 'counted') {
      result.current += 1;
      towardsFreeze += 1;
      if (towardsFreeze === DAYS_PER_FREEZE) {
        towardsFreeze = 0;
        result.freezes = Math.min(MAX_FREEZES, result.freezes + 1);
      }
    } else if (status === 'missed') {
      if (result.current > 0 && result.freezes > 0) {
        result.freezes -= 1;
        status = 'frozen';
        result.frozenDates.push(date);
      } else {
        result.current = 0;
        towardsFreeze = 0;
      }
    }
    result.best = Math.max(result.best, result.current);
    result.statuses.set(date, status);
  }

  // Weekly streak: consecutive weeks with at least one counted day and no broken day.
  const weeks = new Map();
  for (const [date, status] of result.statuses) {
    const key = weekStart(date);
    const week = weeks.get(key) ?? { counted: 0, missed: 0 };
    if (status === 'counted') week.counted += 1;
    if (status === 'missed') week.missed += 1;
    weeks.set(key, week);
  }
  const thisWeek = weekStart(today);
  for (const [key, week] of [...weeks].sort(([a], [b]) => a.localeCompare(b))) {
    if (week.missed) result.weekly = 0;
    else if (week.counted) result.weekly += 1;
    else if (key !== thisWeek) continue; // a fully paused week neither adds nor breaks
  }
  return result;
}
