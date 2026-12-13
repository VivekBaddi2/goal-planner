'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { isValidObjectId } from 'mongoose';
import { signIn, signOut } from '@/auth';
import { requireUser, plain } from '@/lib/data';
import { User, Goal, Action, Rule, Event, DayLog } from '@/lib/models';
import { addDays, isDayKey, weekStart } from '@/lib/dates';
import { ALLOWED, MANUAL_EVENTS, previewEvent } from '@/lib/rules';
import { MISS_REASONS } from '@/lib/reports';

// ---------- input helpers: never trust form data ----------
const text = (form, key, max = 140) => String(form.get(key) ?? '').trim().slice(0, max);
const time = (form, key) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(text(form, key)) ? text(form, key) : '');
const id = (form, key = 'id') => (isValidObjectId(text(form, key)) ? text(form, key) : null);
const fail = (path, message) => redirect(`${path}${path.includes('?') ? '&' : '?'}error=${encodeURIComponent(message)}`);
const refresh = () => revalidatePath('/', 'layout');

/** Every lookup is scoped to the signed-in user. */
const own = (user, _id, type) => (_id ? Goal.findOne({ _id, userId: user.id, type }) : null);

// ---------- session and settings ----------
export async function login() {
  await signIn('google', { redirectTo: '/' });
}

export async function logout() {
  await signOut({ redirectTo: '/signin' });
}

export async function saveTimeZone(timeZone) {
  const user = await requireUser();
  try { new Intl.DateTimeFormat('en', { timeZone: String(timeZone) }); } catch { return; }
  await User.updateOne({ _id: user.id }, { timeZone: String(timeZone) });
  refresh();
}

export async function saveSettings(form) {
  const user = await requireUser();
  const restDays = form.getAll('restDays').map(Number).filter((d) => d >= 0 && d <= 6);
  await User.updateOne({ _id: user.id }, { name: text(form, 'name', 60), restDays });
  refresh();
}

// ---------- end goal and steps ----------
export async function createEndGoal(form) {
  const user = await requireUser();
  const title = text(form, 'title');
  const deadline = text(form, 'deadline');
  if (!title || !isDayKey(deadline) || deadline <= user.today) fail('/goals', 'Add a title and a deadline after today.');
  if (await Goal.exists({ userId: user.id, type: 'end', status: 'active' })) fail('/goals', 'Finish or archive your current goal first.');
  const goal = await Goal.create({ userId: user.id, type: 'end', title, deadline, startDate: user.today });
  const steps = text(form, 'steps', 3000).split('\n').map((s) => s.trim().slice(0, 140)).filter(Boolean);
  await Goal.insertMany(steps.map((s, order) => ({ userId: user.id, type: 'step', parentId: goal._id, title: s, order })));
  refresh();
}

export async function closeEndGoal(form) {
  const user = await requireUser();
  const goal = await own(user, id(form), 'end');
  if (!goal) return;
  goal.status = text(form, 'status') === 'done' ? 'done' : 'archived';
  await goal.save();
  await Action.deleteMany({ userId: user.id, date: { $gte: user.today }, status: 'pending' });
  refresh();
}

export async function addStep(form) {
  const user = await requireUser();
  const goal = await own(user, id(form, 'goalId'), 'end');
  const title = text(form, 'title');
  if (!goal || !title) return;
  const last = await Goal.findOne({ userId: user.id, type: 'step', parentId: goal._id }).sort({ order: -1 });
  await Goal.create({ userId: user.id, type: 'step', parentId: goal._id, title, order: (last?.order ?? -1) + 1 });
  refresh();
}

export async function toggleStep(form) {
  const user = await requireUser();
  const step = await own(user, id(form), 'step');
  if (!step) return;
  step.doneDate = step.doneDate ? null : user.today;
  await step.save();
  refresh();
}

export async function moveStep(form) {
  const user = await requireUser();
  const step = await own(user, id(form), 'step');
  if (!step) return;
  const up = text(form, 'direction') === 'up';
  const other = await Goal.findOne({
    userId: user.id, type: 'step', parentId: step.parentId, order: up ? { $lt: step.order } : { $gt: step.order },
  }).sort({ order: up ? -1 : 1 });
  if (!other) return;
  [step.order, other.order] = [other.order, step.order];
  await Promise.all([step.save(), other.save()]);
  refresh();
}

// ---------- weekly and daily goals ----------
async function removeDaily(user, dailyIds) {
  await Action.deleteMany({ userId: user.id, goalId: { $in: dailyIds }, date: { $gte: user.today }, status: 'pending' });
  await Rule.deleteMany({ userId: user.id, goalId: { $in: dailyIds } });
  await Goal.deleteMany({ userId: user.id, _id: { $in: dailyIds } });
}

async function removeWeekly(user, weeklyIds) {
  const dailies = await Goal.find({ userId: user.id, type: 'daily', parentId: { $in: weeklyIds } }, '_id');
  await removeDaily(user, dailies.map((d) => d._id));
  await Goal.deleteMany({ userId: user.id, _id: { $in: weeklyIds } });
}

export async function deleteGoal(form) {
  const user = await requireUser();
  const goal = await Goal.findOne({ _id: id(form), userId: user.id });
  if (!goal) return;
  if (goal.type === 'daily') await removeDaily(user, [goal._id]);
  if (goal.type === 'weekly') await removeWeekly(user, [goal._id]);
  if (goal.type === 'step') {
    const weeklies = await Goal.find({ userId: user.id, type: 'weekly', parentId: goal._id }, '_id');
    await removeWeekly(user, weeklies.map((w) => w._id));
    await goal.deleteOne();
  }
  refresh();
}

export async function addWeeklyGoal(form) {
  const user = await requireUser();
  const step = await own(user, id(form, 'stepId'), 'step');
  const title = text(form, 'title');
  const week = text(form, 'week');
  if (!step || !title || !isDayKey(week) || week < weekStart(user.today)) return;
  await Goal.create({ userId: user.id, type: 'weekly', parentId: step._id, title, weekStart: weekStart(week) });
  refresh();
}

/** Create the dated actions for a daily goal, from today onwards. Existing check-ins are kept. */
async function schedule(user, daily, week) {
  const dates = daily.days.map((d) => addDays(week, d)).filter((date) => date >= user.today);
  if (!dates.length) return;
  const { title, startTime, endTime, priority, minimum } = daily;
  await Action.bulkWrite(dates.map((date) => ({
    updateOne: {
      filter: { userId: user.id, goalId: daily._id, date, bonus: false },
      update: { $setOnInsert: { weeklyId: daily.parentId, title, startTime, endTime, priority, minimum } },
      upsert: true,
    },
  })));
}

export async function saveDailyGoal(form) {
  const user = await requireUser();
  const weekly = await own(user, id(form, 'weeklyId'), 'weekly');
  if (!weekly || weekly.weekStart < weekStart(user.today)) return;
  const path = `/week?week=${weekly.weekStart}`;
  const days = [...new Set(form.getAll('days').map(Number).filter((d) => d >= 0 && d <= 6))].sort();
  const fields = {
    title: text(form, 'title'),
    days,
    startTime: time(form, 'startTime'),
    endTime: time(form, 'endTime'),
    priority: text(form, 'priority') === 'optional' ? 'optional' : 'must',
    minimum: text(form, 'minimum'),
  };
  if (!fields.title || !days.length) fail(path, 'A daily action needs a name and at least one day.');

  let daily = await own(user, id(form), 'daily');
  if (!daily && days.every((d) => addDays(weekly.weekStart, d) < user.today)) {
    fail(path, 'Those days have already passed. Pick a later day or plan next week.');
  }
  if (daily) {
    Object.assign(daily, fields);
    await daily.save();
    await Action.deleteMany({ userId: user.id, goalId: daily._id, date: { $gte: user.today }, status: 'pending' });
  } else {
    daily = await Goal.create({ ...fields, userId: user.id, type: 'daily', parentId: weekly._id });
  }
  await schedule(user, daily, weekly.weekStart);
  refresh();
}

export async function copyLastWeek(form) {
  const user = await requireUser();
  const week = text(form, 'week');
  if (!isDayKey(week) || week < weekStart(user.today)) return;
  if (await Goal.exists({ userId: user.id, type: 'weekly', weekStart: week })) return;
  // Only carry over plans that belong to the goal you are working on now.
  const goal = await Goal.findOne({ userId: user.id, type: 'end', status: 'active' });
  if (!goal) return;
  const steps = await Goal.find({ userId: user.id, type: 'step', parentId: goal._id }, '_id');
  const previous = await Goal.find({
    userId: user.id, type: 'weekly', weekStart: addDays(week, -7), parentId: { $in: steps.map((s) => s._id) },
  }).lean();
  for (const weekly of previous) {
    const copy = await Goal.create({ userId: user.id, type: 'weekly', parentId: weekly.parentId, title: weekly.title, weekStart: week });
    const dailies = await Goal.find({ userId: user.id, type: 'daily', parentId: weekly._id }).lean();
    for (const { _id, createdAt, updatedAt, ...rest } of dailies) {
      const daily = await Goal.create({ ...rest, parentId: copy._id });
      // Rules written for last week's action follow it into the new week.
      const rules = await Rule.find({ userId: user.id, goalId: _id }).lean();
      await Rule.insertMany(rules.map(({ _id: ignored, ...rule }) => ({ ...rule, goalId: daily._id })));
      await schedule(user, daily, week);
    }
  }
  refresh();
}

// ---------- check-ins and events ----------
export async function checkIn(form) {
  const user = await requireUser();
  const status = text(form, 'status');
  if (!['pending', 'done', 'minimum', 'partial', 'missed', 'skipped'].includes(status)) return;
  const reason = text(form, 'missReason');
  const failed = ['partial', 'missed', 'skipped'].includes(status);
  // Only the last 7 days can be edited, and never the future.
  await Action.updateOne(
    { _id: id(form), userId: user.id, date: { $gte: addDays(user.today, -7), $lte: user.today } },
    { status, missReason: failed && reason in MISS_REASONS ? reason : '' },
  );
  refresh();
}

export async function applyEvent(form) {
  const user = await requireUser();
  const trigger = text(form, 'trigger');
  if (!MANUAL_EVENTS.includes(trigger)) return;
  const [actions, rules] = await Promise.all([
    Action.find({ userId: user.id, date: user.today }).lean(),
    Rule.find({ userId: user.id }).lean(),
  ]);
  const list = plain(actions);
  // Recompute on the server so only what the rules allow is changed.
  const { pause, changes } = previewEvent({ trigger, actions: list, rules: plain(rules) });
  let actionIds = changes.map((c) => c.actionId);
  if (pause) {
    await DayLog.updateOne({ userId: user.id, date: user.today }, { paused: true }, { upsert: true });
    actionIds = list.filter((a) => a.status === 'pending').map((a) => a.id);
  }
  for (const change of changes) {
    await Action.updateOne({ _id: change.actionId, userId: user.id }, change.patch);
  }
  if (pause || actionIds.length) await Event.create({ userId: user.id, date: user.today, trigger, actionIds });
  redirect('/');
}

export async function resumeDay() {
  const user = await requireUser();
  await DayLog.deleteOne({ userId: user.id, date: user.today });
  await Event.deleteMany({ userId: user.id, date: user.today, trigger: 'sick_travel' });
  refresh();
}

export async function answerPrompt(form) {
  const user = await requireUser();
  const action = await Action.findOne({ _id: id(form), userId: user.id, date: user.today, status: 'pending' });
  if (!action) return;
  const choice = text(form, 'choice');
  if (choice === 'minimum') action.useMinimum = true;
  else if (choice === 'skip') action.status = 'skipped';
  else if (choice === 'move' && time(form, 'startTime')) Object.assign(action, { startTime: time(form, 'startTime'), endTime: '' });
  else return;
  await action.save();
  await Event.create({ userId: user.id, date: user.today, trigger: 'not_started', actionIds: [action._id] });
  refresh();
}

export async function addBonus(form) {
  const user = await requireUser();
  const source = await Action.findOne({ _id: id(form), userId: user.id, date: { $gt: user.today } }).lean();
  if (!source || !(await Rule.exists({ userId: user.id, trigger: 'finished_early' }))) return;
  const { goalId, weeklyId, title, minimum } = source;
  const result = await Action.findOneAndUpdate(
    { userId: user.id, goalId, date: user.today, bonus: true },
    { $setOnInsert: { weeklyId, title, minimum, priority: 'optional' } },
    { upsert: true, returnDocument: 'after' },
  );
  await Event.create({ userId: user.id, date: user.today, trigger: 'finished_early', actionIds: [result._id] });
  redirect('/');
}

// ---------- rules ----------
export async function addRule(form) {
  const user = await requireUser();
  const trigger = text(form, 'trigger');
  if (!ALLOWED[trigger]) return;
  const chosen = text(form, 'response');
  const response = ALLOWED[trigger].includes(chosen) ? chosen : ALLOWED[trigger][0];
  const goal = await own(user, id(form, 'goalId'), 'daily');
  const rule = {
    userId: user.id, trigger, response, goalId: goal?._id ?? null,
    backupTime: time(form, 'backupTime'), notStartedBy: time(form, 'notStartedBy'),
  };
  if (response === 'move' && !rule.backupTime) fail('/rules', 'Pick a backup time for this rule.');
  if (trigger === 'not_started' && !rule.notStartedBy) fail('/rules', 'Pick the "not started by" time.');
  // One rule per trigger and target, so it is always clear which one applies.
  await Rule.deleteMany({ userId: user.id, trigger, goalId: rule.goalId });
  await Rule.create(rule);
  refresh();
}

export async function deleteRule(form) {
  const user = await requireUser();
  await Rule.deleteOne({ _id: id(form), userId: user.id });
  refresh();
}
