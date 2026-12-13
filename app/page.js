import TodayView from '@/components/views/TodayView';
import LiveClock from '@/components/LiveClock';
import { requireUser, getHistory, plain } from '@/lib/data';
import { Rule } from '@/lib/models';
import { addDays, isDayKey, nowTime, weekStart, weekday } from '@/lib/dates';
import { duePrompts, previewEvent, MANUAL_EVENTS } from '@/lib/rules';

export default async function TodayPage({ searchParams }) {
  const user = await requireUser();
  const query = await searchParams;
  const date = isDayKey(query.date) && query.date <= user.today && query.date >= addDays(user.today, -7) ? query.date : user.today;
  const [{ actions, pausedDates, streaks }, ruleDocs] = await Promise.all([getHistory(user), Rule.find({ userId: user.id }).lean()]);
  const rules = plain(ruleDocs);
  const todays = actions.filter((a) => a.date === date);
  const isToday = date === user.today;
  const restDay = user.restDays.includes(weekday(date));
  const paused = pausedDates.has(date);
  const event = MANUAL_EVENTS.includes(query.event) ? query.event : null;

  let next = null;
  if (event === 'finished_early' && rules.some((r) => r.trigger === 'finished_early')) {
    next = todays.find((a) => a.status === 'pending')
      ?? actions.find((a) => a.date > user.today && a.status === 'pending' && !a.bonus
        && !todays.some((t) => t.bonus && t.goalId === a.goalId));
  }

  return (
    <>
      <LiveClock timeZone={user.timeZone} />
      <TodayView
        date={date} today={user.today} actions={todays} streaks={streaks} paused={paused} restDay={restDay}
        prompts={isToday && !paused && !restDay ? duePrompts({ actions: todays, rules, history: actions, time: nowTime(user.timeZone), isToday }) : []}
        event={event} preview={event ? previewEvent({ trigger: event, actions: todays, rules }) : null} next={next}
        weekActions={actions.filter((a) => weekStart(a.date) === weekStart(user.today))}
      />
    </>
  );
}
