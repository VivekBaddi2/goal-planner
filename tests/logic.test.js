import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, isDayKey, todayKey, nowTime, weekStart, weekday } from '../lib/dates.js';
import { computeStreaks } from '../lib/streaks.js';
import { previewEvent, duePrompts, ruleFor } from '../lib/rules.js';
import { dailyCompletion, goalProgress, missReasons, ruleStats } from '../lib/reports.js';

const act = (date, status = 'done', extra = {}) => ({ id: date + status, date, status, priority: 'must', ...extra });
const run = (statuses, start = '2026-11-02') => statuses.map((s, i) => act(addDays(start, i), s));

test('dates: week starts Monday, time zone decides today', () => {
  assert.equal(weekStart('2026-12-13'), '2026-12-07');
  assert.equal(weekday('2026-12-13'), 6);
  const now = new Date('2026-12-12T20:00:00Z');
  assert.equal(todayKey('Asia/Kolkata', now), '2026-12-13');
  assert.equal(nowTime('Asia/Kolkata', now), '01:30');
  assert.equal(todayKey('Not/AZone', now), '2026-12-12');
  assert.equal(isDayKey('2026-02-30'), false);
});

test('streak counts done and minimum days, today stays open', () => {
  const actions = [...run(['done', 'minimum', 'done']), act('2026-11-05', 'pending')];
  const s = computeStreaks({ actions, today: '2026-11-05' });
  assert.equal(s.current, 3);
  assert.equal(s.statuses.get('2026-11-05'), 'open');
});

test('a missed day breaks the streak when no freeze is saved', () => {
  const s = computeStreaks({ actions: run(['done', 'done', 'missed', 'done']), today: '2026-11-05' });
  assert.equal(s.current, 1);
  assert.equal(s.best, 2);
});

test('a past pending action counts as missed', () => {
  const s = computeStreaks({ actions: run(['done', 'pending', 'done']), today: '2026-11-04' });
  assert.equal(s.current, 1);
});

test('seven counted days earn a freeze that covers one miss', () => {
  const s = computeStreaks({ actions: run([...Array(7).fill('done'), 'missed', 'done']), today: '2026-11-10' });
  assert.equal(s.current, 8);
  assert.equal(s.freezes, 0);
  assert.deepEqual(s.frozenDates, ['2026-11-09']);
});

test('paused and rest days neither add nor break', () => {
  const actions = run(['done', 'pending', 'pending', 'done']);
  const s = computeStreaks({ actions, today: '2026-11-05', pausedDates: new Set(['2026-11-03']), restDays: [2] });
  assert.equal(s.current, 2);
});

test('optional actions are not required', () => {
  const actions = [act('2026-11-02'), act('2026-11-02', 'missed', { id: 'x', priority: 'optional' })];
  assert.equal(computeStreaks({ actions, today: '2026-11-03' }).current, 1);
});

const rules = [
  { id: 'all', goalId: null, trigger: 'running_late', response: 'minimum' },
  { id: 'own', goalId: 'g1', trigger: 'running_late', response: 'move', backupTime: '21:30' },
  { id: 'ns', goalId: null, trigger: 'not_started', response: 'prompt', notStartedBy: '19:30' },
  { id: 'mt', goalId: null, trigger: 'missed_twice', response: 'shrink' },
];
const pending = { id: 'a', goalId: 'g1', title: 'Design', date: '2026-11-05', status: 'pending', startTime: '19:00', minimum: '15 min' };

test('a rule for one action beats a rule for all', () => {
  assert.equal(ruleFor(rules, pending, 'running_late').id, 'own');
  assert.equal(ruleFor(rules, { ...pending, goalId: 'g2' }, 'running_late').id, 'all');
});

test('running late previews a move, and skips finished actions', () => {
  const { changes } = previewEvent({ trigger: 'running_late', actions: [pending, { ...pending, id: 'b', status: 'done' }], rules });
  assert.equal(changes.length, 1);
  assert.equal(changes[0].patch.startTime, '21:30');
  assert.equal(previewEvent({ trigger: 'sick_travel', actions: [], rules: [] }).pause, true);
});

test('time and repeat-miss prompts', () => {
  const history = [act('2026-11-03', 'missed', { goalId: 'g1' }), act('2026-11-04', 'pending', { goalId: 'g1' })];
  const kinds = (time, isToday) => duePrompts({ actions: [pending], rules, history, time, isToday }).map((p) => p.kind);
  assert.deepEqual(kinds('19:45', true), ['not_started', 'missed_twice']);
  assert.deepEqual(kinds('18:00', true), ['missed_twice']);
});

test('reports ignore unfinished future work', () => {
  const actions = [...run(['done', 'missed']), act('2026-11-04', 'pending')];
  const days = dailyCompletion(actions, '2026-11-04', 3);
  assert.deepEqual(days.map((d) => d.percent), [100, 0, null]);
  assert.equal(missReasons(actions, '2026-11-04').find((r) => r.key === 'other').count, 1);
});

test('goal progress compares done steps with the plan', () => {
  const data = goalProgress({ startDate: '2026-11-01', deadline: '2026-11-11', today: '2026-11-06', steps: [{ doneDate: '2026-11-03' }, { doneDate: null }] });
  const now = data.find((d) => d.date === '2026-11-06');
  assert.deepEqual([now.planned, now.actual], [50, 50]);
  assert.equal(data.at(-1).actual, null);
});

test('a rule helped if the changed action was still done', () => {
  const stats = ruleStats([{ trigger: 'low_energy', actionIds: ['1', '2'] }], [{ id: '1', status: 'minimum' }, { id: '2', status: 'missed' }]);
  assert.deepEqual(stats[0], { trigger: 'low_energy', fired: 1, affected: 2, helped: 1 });
});
