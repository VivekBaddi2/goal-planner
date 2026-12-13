import WeekView from '@/components/views/WeekView';
import { requireUser, getEndGoal, plain } from '@/lib/data';
import { Goal, Action } from '@/lib/models';
import { addDays, isDayKey, weekStart } from '@/lib/dates';

export default async function WeekPage({ searchParams }) {
  const user = await requireUser();
  const query = await searchParams;
  const week = weekStart(isDayKey(query.week) ? query.week : user.today);
  const [{ steps }, weekDocs, actions, previous] = await Promise.all([
    getEndGoal(user),
    Goal.find({ userId: user.id, type: 'weekly', weekStart: week }).sort({ createdAt: 1 }).lean(),
    Action.find({ userId: user.id, date: { $gte: week, $lte: addDays(week, 6) } }).sort({ startTime: 1 }).lean(),
    Goal.exists({ userId: user.id, type: 'weekly', weekStart: addDays(week, -7) }),
  ]);
  // Goals from archived end goals stay in history but are not shown for planning.
  const stepIds = new Set(steps.map((s) => s.id));
  const weeklies = plain(weekDocs).filter((w) => stepIds.has(w.parentId));
  const dailies = await Goal.find({ userId: user.id, type: 'daily', parentId: { $in: weeklies.map((w) => w.id) } }).sort({ startTime: 1 }).lean();
  return (
    <WeekView week={week} today={user.today} steps={steps} weeklies={weeklies} dailies={plain(dailies)}
      actions={plain(actions)} canCopy={Boolean(previous) && !weekDocs.length} error={query.error} />
  );
}
