import Link from 'next/link';
import { PageHeader, ErrorNote, Progress, Hidden } from '../ui';
import { STATUS } from '../ActionCard';
import { addWeeklyGoal, copyLastWeek, deleteGoal, saveDailyGoal } from '@/app/actions';
import { addDays, formatDay, weekDays, weekStart, weekday, DAY_NAMES } from '@/lib/dates';
import { COUNTED } from '@/lib/streaks';

function DailyForm({ weeklyId, daily, firstDay }) {
  // New actions default to the days still ahead.
  const preset = (i) => (firstDay > 4 ? i >= firstDay : i >= firstDay && i < 5);
  return (
    <form action={saveDailyGoal} className="mt-3 grid gap-3 sm:grid-cols-2">
      <Hidden values={{ weeklyId, id: daily?.id }} />
      <label className="label sm:col-span-2">Action<input name="title" required maxLength={140} defaultValue={daily?.title} className="field" placeholder="Design the home page" /></label>
      <fieldset className="sm:col-span-2">
        <legend className="mb-1 text-xs font-semibold text-muted">Days</legend>
        <div className="flex flex-wrap gap-1">
          {DAY_NAMES.map((d, i) => (
            <label key={d} className="cursor-pointer">
              <input type="checkbox" name="days" value={i} defaultChecked={daily ? daily.days.includes(i) : preset(i)} className="peer sr-only" />
              <span className="chip !py-2 border border-line peer-checked:border-transparent peer-checked:bg-lavender peer-checked:text-lavender-ink peer-focus-visible:outline-2">{d}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="label">Start<input type="time" name="startTime" defaultValue={daily?.startTime} className="field" /></label>
      <label className="label">End<input type="time" name="endTime" defaultValue={daily?.endTime} className="field" /></label>
      <label className="label">Priority
        <select name="priority" defaultValue={daily?.priority ?? 'must'} className="field"><option value="must">Must do</option><option value="optional">Optional</option></select>
      </label>
      <label className="label">Minimum version<input name="minimum" maxLength={140} defaultValue={daily?.minimum} className="field" placeholder="Sketch for 15 minutes" /></label>
      <button className="btn-primary sm:col-span-2">{daily ? 'Save changes' : 'Add action'}</button>
    </form>
  );
}

export default function WeekView({ week, today, steps, weeklies, dailies, actions, canCopy, error }) {
  const past = week < weekStart(today);
  const stepName = (id) => steps.find((s) => s.id === id)?.title;
  const firstDay = week > today ? 0 : weekday(today);
  const open = steps.filter((s) => !s.doneDate);
  return (
    <>
      <PageHeader title="Week planner" subtitle={`${formatDay(week, { day: 'numeric', month: 'short' })} to ${formatDay(addDays(week, 6), { day: 'numeric', month: 'short' })}`}>
        <div className="flex gap-2">
          <Link className="btn-small" href={`/week?week=${addDays(week, -7)}`}>← Previous</Link>
          <Link className="btn-small" href="/week">This week</Link>
          <Link className="btn-small" href={`/week?week=${addDays(week, 7)}`}>Next →</Link>
        </div>
      </PageHeader>
      <ErrorNote message={error} />

      <ol className="mb-6 grid gap-2 md:grid-cols-7">
        {weekDays(week).map((date, i) => (
          <li key={date} className={`card !p-3 ${date === today ? '!border-lavender-ink' : ''}`}>
            <p className="font-bold">{DAY_NAMES[i]} <span className="font-normal text-muted">{Number(date.slice(8))}</span></p>
            <ul className="mt-2 space-y-1">
              {actions.filter((a) => a.date === date).map((a) => (
                <li key={a.id} className={`rounded-lg px-2 py-1 text-xs ${STATUS[a.status]?.[1] ?? 'bg-sky text-sky-ink'}`}>
                  {a.startTime && <strong>{a.startTime} </strong>}{a.title}{STATUS[a.status] && <span className="sr-only"> ({a.status})</span>}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>

      <div className="space-y-4">
        {weeklies.map((w) => {
          const mine = actions.filter((a) => a.weeklyId === w.id);
          const done = mine.filter((a) => COUNTED.includes(a.status)).length;
          return (
            <section key={w.id} className="card">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold">{w.title}</h2>
                  <p className="text-muted">Step: {stepName(w.parentId) ?? 'removed'} · {done} of {mine.length} done</p>
                </div>
                <details className="text-right">
                  <summary className="btn-small list-none">Delete</summary>
                  <form action={deleteGoal} className="mt-1"><Hidden values={{ id: w.id }} /><button className="btn-small text-rose-ink">Confirm delete</button></form>
                </details>
              </div>
              <div className="my-3"><Progress value={done} max={mine.length} label={`${w.title} progress`} /></div>
              <ul className="divide-y divide-line">
                {dailies.filter((d) => d.parentId === w.id).map((d) => (
                  <li key={d.id} className="py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p><strong>{d.title}</strong> <span className="text-muted">{d.days.map((i) => DAY_NAMES[i]).join(', ')}{d.startTime && ` · ${d.startTime}`}{d.priority === 'optional' && ' · optional'}</span></p>
                      {!past && (
                        <form action={deleteGoal}><Hidden values={{ id: d.id }} /><button className="btn-small" aria-label={`Remove ${d.title}`}>Remove</button></form>
                      )}
                    </div>
                    {!past && <details><summary className="cursor-pointer text-xs font-semibold text-lavender-ink">Edit</summary><DailyForm weeklyId={w.id} daily={d} firstDay={firstDay} /></details>}
                  </li>
                ))}
              </ul>
              {!past && <details className="mt-2"><summary className="btn-soft list-none">+ Add daily action</summary><DailyForm weeklyId={w.id} firstDay={firstDay} /></details>}
            </section>
          );
        })}
      </div>

      {!past && (
        <div className="mt-4 space-y-3">
          {canCopy && <form action={copyLastWeek}><Hidden values={{ week }} /><button className="btn-soft">Copy last week’s plan</button></form>}
          {open.length ? (
            <form action={addWeeklyGoal} className="card grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
              <Hidden values={{ week }} />
              <label className="label">Weekly goal<input name="title" required maxLength={140} className="field" placeholder="Finish 3 page designs" /></label>
              <label className="label">Moves this step forward
                <select name="stepId" className="field">{open.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</select>
              </label>
              <button className="btn-primary">Add weekly goal</button>
            </form>
          ) : (
            <p className="card">Weekly goals hang off a step. <Link href="/goals" className="font-semibold text-lavender-ink underline">Add an end goal and steps first</Link>.</p>
          )}
        </div>
      )}
    </>
  );
}
