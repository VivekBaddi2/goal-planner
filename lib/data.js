import { redirect } from 'next/navigation';
import { cache } from 'react';
import { auth } from '@/auth';
import { connectDb } from './db.js';
import { User, Goal, Action, Rule, DayLog } from './models.js';
import { todayKey } from './dates.js';
import { computeStreaks } from './streaks.js';

const STARTER_RULES = [
  { trigger: 'low_energy', response: 'minimum' },
  { trigger: 'finished_early', response: 'bonus' },
  { trigger: 'missed_twice', response: 'shrink' },
];

/** Mongo documents to plain objects with string ids, safe to hand to components. */
export const plain = (docs) => JSON.parse(JSON.stringify(docs)).map(({ _id, __v, ...rest }) => ({ id: _id, ...rest }));

export const requireUser = cache(async () => {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) redirect('/signin');
  await connectDb();
  const result = await User.findOneAndUpdate(
    { email },
    { $setOnInsert: { email, name: session.user.name ?? '' } },
    { upsert: true, returnDocument: 'after', includeResultMetadata: true },
  ).lean();
  const user = result.value;
  if (!result.lastErrorObject?.updatedExisting) {
    await Rule.insertMany(STARTER_RULES.map((r) => ({ ...r, userId: user._id })));
  }
  return {
    id: user._id, // ObjectId, for queries
    name: user.name,
    email,
    timeZone: user.timeZone,
    restDays: [...user.restDays],
    today: todayKey(user.timeZone),
  };
});

export async function getHistory(user) {
  const [actions, logs] = await Promise.all([
    Action.find({ userId: user.id }).sort({ date: 1, startTime: 1 }).lean(),
    DayLog.find({ userId: user.id, paused: true }).lean(),
  ]);
  const list = plain(actions);
  const pausedDates = new Set(logs.map((l) => l.date));
  const streaks = computeStreaks({ actions: list, today: user.today, restDays: user.restDays, pausedDates });
  return { actions: list, pausedDates, streaks };
}

export async function getEndGoal(user) {
  const goal = await Goal.findOne({ userId: user.id, type: 'end', status: 'active' }).lean();
  if (!goal) return { goal: null, steps: [] };
  const steps = await Goal.find({ userId: user.id, type: 'step', parentId: goal._id }).sort({ order: 1 }).lean();
  return { goal: plain([goal])[0], steps: plain(steps) };
}
