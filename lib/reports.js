import { addDays, diffDays, weekday, weekStart, DAY_NAMES } from './dates.js';
import { COUNTED } from './streaks.js';

export const MISS_REASONS = {
  no_time: 'No time',
  low_energy: 'Low energy',
  forgot: 'Forgot',
  blocked: 'Blocked',
  distracted: 'Distracted',
  other: 'Other or not given',
};

export const SLOTS = ['Morning', 'Afternoon', 'Evening', 'Any time'];
export function slotOf(time) {
  if (!time) return 'Any time';
  if (time < '12:00') return 'Morning';
  if (time < '17:00') return 'Afternoon';
  return 'Evening';
}

const percent = (done, total) => (total ? Math.round((done / total) * 100) : null);
const rate = (list) => percent(list.filter((a) => COUNTED.includes(a.status)).length, list.length);

/** Past actions plus anything already checked in today. Unfinished future work is not a failure. */
export function settled(actions, today) {
  return actions.filter((a) => a.date < today || (a.date === today && a.status !== 'pending'));
}

export function dailyCompletion(actions, today, days = 14) {
  const list = settled(actions, today);
  return Array.from({ length: days }, (_, i) => {
    const date = addDays(today, i - days + 1);
    return { date, percent: rate(list.filter((a) => a.date === date)) };
  });
}

export function weeklyCompletion(actions, today, weeks = 8) {
  const list = settled(actions, today);
  return Array.from({ length: weeks }, (_, i) => {
    const week = addDays(weekStart(today), (i - weeks + 1) * 7);
    return { week, percent: rate(list.filter((a) => weekStart(a.date) === week)) };
  });
}

export function missReasons(actions, today) {
  const missed = settled(actions, today).filter((a) => !COUNTED.includes(a.status));
  return Object.entries(MISS_REASONS)
    .map(([key, label]) => ({
      key, label,
      count: missed.filter((a) => (a.missReason || 'other') === key).length,
    }));
}

export function slotGrid(actions, today) {
  const list = settled(actions, today);
  return SLOTS.map((slot) => ({
    slot,
    cells: DAY_NAMES.map((day, i) => {
      const group = list.filter((a) => slotOf(a.startTime) === slot && weekday(a.date) === i);
      return { day, total: group.length, percent: rate(group) };
    }),
  }));
}

export function heatmap(actions, today, weeks = 26) {
  const list = settled(actions, today);
  const start = addDays(weekStart(today), -(weeks - 1) * 7);
  return Array.from({ length: weeks }, (_, w) => Array.from({ length: 7 }, (_, d) => {
    const date = addDays(start, w * 7 + d);
    return { date, future: date > today, percent: rate(list.filter((a) => a.date === date)) };
  }));
}

/** Share of steps finished over time, against a straight line to the deadline. */
export function goalProgress({ startDate, deadline, steps, today }) {
  if (!steps.length) return [];
  const span = Math.max(1, diffDays(startDate, deadline));
  const end = today > deadline ? today : deadline;
  const total = Math.max(1, diffDays(startDate, end));
  const step = Math.max(1, Math.ceil(total / 24));
  const dates = [];
  for (let i = 0; i < total; i += step) dates.push(addDays(startDate, i));
  dates.push(end);
  if (today > startDate && today < end && !dates.includes(today)) dates.push(today);
  return dates.sort().map((date) => ({
    date,
    planned: Math.min(100, Math.round((diffDays(startDate, date) / span) * 100)),
    actual: date <= today ? percent(steps.filter((s) => s.doneDate && s.doneDate <= date).length, steps.length) : null,
  }));
}

/** "Helped" means the action the rule changed still got done, at least in minimum form. */
export function ruleStats(events, actions) {
  const byId = new Map(actions.map((a) => [a.id, a]));
  const stats = {};
  for (const event of events) {
    const row = (stats[event.trigger] ??= { trigger: event.trigger, fired: 0, affected: 0, helped: 0 });
    row.fired += 1;
    for (const id of event.actionIds) {
      const action = byId.get(id);
      if (!action) continue;
      row.affected += 1;
      if (COUNTED.includes(action.status)) row.helped += 1;
    }
  }
  return Object.values(stats);
}
