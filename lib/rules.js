import { COUNTED } from './streaks.js';

export const TRIGGERS = {
  running_late: 'Work or a meeting runs late',
  low_energy: 'Energy is low',
  not_started: 'Not started by a set time',
  sick_travel: 'Sick or travelling',
  missed_twice: 'Missed twice in a row',
  finished_early: 'Finished early',
};

export const RESPONSES = {
  move: 'Move to a backup time slot',
  minimum: 'Switch to the minimum version',
  prompt: 'Ask me: minimum, move or skip',
  pause: 'Pause the day and protect the streak',
  shrink: 'Ask me to shrink or split it',
  bonus: 'Offer the next action as a bonus',
};

/** Each trigger has one sensible response, plus alternatives where they make sense. */
export const ALLOWED = {
  running_late: ['move', 'minimum'],
  low_energy: ['minimum', 'move'],
  not_started: ['prompt'],
  sick_travel: ['pause'],
  missed_twice: ['shrink'],
  finished_early: ['bonus'],
};

/** Events the user taps on the Today screen. The others are detected automatically. */
export const MANUAL_EVENTS = ['running_late', 'low_energy', 'sick_travel', 'finished_early'];

/** A rule written for one daily action beats a rule written for all of them. */
export function ruleFor(rules, action, trigger) {
  const matches = rules.filter((r) => r.trigger === trigger);
  return matches.find((r) => r.goalId && r.goalId === action.goalId)
    ?? matches.find((r) => !r.goalId)
    ?? null;
}

/** What would change if this event happened now. Pure: nothing is saved. */
export function previewEvent({ trigger, actions, rules }) {
  if (trigger === 'sick_travel') return { pause: true, changes: [] };
  const changes = [];
  for (const action of actions) {
    if (action.status !== 'pending') continue;
    const rule = ruleFor(rules, action, trigger);
    if (!rule) continue;
    if (rule.response === 'move' && rule.backupTime && rule.backupTime !== action.startTime) {
      changes.push({
        actionId: action.id, ruleId: rule.id, title: action.title, patch: { startTime: rule.backupTime, endTime: '' },
        summary: `Move from ${action.startTime || 'any time'} to ${rule.backupTime}`,
      });
    } else if (rule.response === 'minimum' && action.minimum && !action.useMinimum) {
      changes.push({
        actionId: action.id, ruleId: rule.id, title: action.title, patch: { useMinimum: true },
        summary: `Do the minimum version: ${action.minimum}`,
      });
    }
  }
  return { pause: false, changes };
}

/** Time-based and history-based rules, checked whenever the Today screen loads. */
export function duePrompts({ actions, rules, history, time, isToday }) {
  const prompts = [];
  for (const action of actions) {
    if (action.status !== 'pending') continue;
    const late = ruleFor(rules, action, 'not_started');
    if (isToday && !action.useMinimum && late?.notStartedBy && time >= late.notStartedBy && time >= (action.startTime || '00:00')) {
      prompts.push({ kind: 'not_started', actionId: action.id, ruleId: late.id, title: action.title, backupTime: late.backupTime });
    }
    const repeat = ruleFor(rules, action, 'missed_twice');
    if (repeat && action.goalId) {
      const last = history
        .filter((h) => h.goalId === action.goalId && h.date < action.date)
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 2);
      if (last.length === 2 && last.every((h) => !COUNTED.includes(h.status))) {
        prompts.push({ kind: 'missed_twice', actionId: action.id, ruleId: repeat.id, title: action.title, goalId: action.goalId });
      }
    }
  }
  return prompts;
}
