import ReportsView from '@/components/views/ReportsView';
import { requireUser, getHistory, getEndGoal, plain } from '@/lib/data';
import { Event } from '@/lib/models';
import { dailyCompletion, goalProgress, heatmap, missReasons, ruleStats, settled, slotGrid, weeklyCompletion } from '@/lib/reports';
import { COUNTED } from '@/lib/streaks';

export default async function ReportsPage() {
  const user = await requireUser();
  const [{ actions, pausedDates, streaks }, { goal, steps }, events] = await Promise.all([
    getHistory(user), getEndGoal(user), Event.find({ userId: user.id }).lean(),
  ]);
  // Paused and rest days are not failures, so unfinished work on them is left out.
  const fair = actions.filter((a) => COUNTED.includes(a.status) || !(pausedDates.has(a.date) || streaks.statuses.get(a.date) === 'paused'));
  const past = settled(fair, user.today);
  return (
    <ReportsView
      streaks={{ current: streaks.current, best: streaks.best }}
      total={past.length} done={past.filter((a) => COUNTED.includes(a.status)).length}
      daily={dailyCompletion(fair, user.today)} weekly={weeklyCompletion(fair, user.today)}
      heat={heatmap(fair, user.today)} grid={slotGrid(fair, user.today)} reasons={missReasons(fair, user.today)}
      progress={goal ? goalProgress({ startDate: goal.startDate, deadline: goal.deadline, steps, today: user.today }) : []}
      rules={ruleStats(plain(events), actions)}
    />
  );
}
