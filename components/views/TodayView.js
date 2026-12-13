import Link from 'next/link';
import ActionCard, { timeLabel } from '../ActionCard';
import { PageHeader, Progress, Hidden } from '../ui';
import { addBonus, answerPrompt, applyEvent, resumeDay } from '@/app/actions';
import { addDays, formatDay, weekDays, weekStart, DAY_NAMES } from '@/lib/dates';
import { TRIGGERS } from '@/lib/rules';
import { COUNTED } from '@/lib/streaks';

const EVENT_LABELS = { running_late: 'Running late', low_energy: 'Low energy', sick_travel: 'Sick or travelling', finished_early: 'Finished early' };

function Preview({ event, preview, next }) {
  const nothing = !preview.pause && !preview.changes.length;
  return (
    <section className="pop rounded-card bg-butter p-5 text-butter-ink" aria-live="polite">
      <h2 className="text-lg font-bold">If {TRIGGERS[event].toLowerCase()}, then…</h2>
      {event === 'finished_early' ? (
        <div className="mt-2">
          {next?.action ? <p>Next up {next.action.date === next.today ? 'today' : `on ${formatDay(next.action.date)}`}: <strong>{next.action.title}</strong> ({timeLabel(next.action)})</p> : <p>Nothing else is planned, or the finished-early rule is off.</p>}
          {next?.action && next.action.date > next.today && (
            <form action={addBonus} className="mt-3"><Hidden values={{ id: next.action.id }} /><button className="btn-primary">Do it today as a bonus</button></form>
          )}
        </div>
      ) : (
        <>
          {preview.pause && <p className="mt-2">Today will be paused. Your streak is safe and nothing counts as missed.</p>}
          <ul className="mt-2 space-y-1">
            {preview.changes.map((c) => <li key={c.actionId}><strong>{c.title}</strong>: {c.summary}</li>)}
          </ul>
          {nothing && <p className="mt-2">No rule changes anything right now. <Link className="underline" href="/rules">Add a rule</Link>.</p>}
          {!nothing && (
            <form action={applyEvent} className="mt-3"><Hidden values={{ trigger: event }} /><button className="btn-primary">Apply changes</button></form>
          )}
        </>
      )}
      <Link href="/" className="mt-3 inline-block font-semibold underline">Close</Link>
    </section>
  );
}

function Prompt({ prompt }) {
  if (prompt.kind === 'missed_twice') {
    return (
      <div className="rounded-card bg-rose p-5 text-rose-ink">
        <p><strong>{prompt.title}</strong> was missed twice in a row. Make it smaller or split it.</p>
        <Link href="/week" className="btn-ghost mt-3">Edit in week planner</Link>
      </div>
    );
  }
  return (
    <div className="rounded-card bg-butter p-5 text-butter-ink">
      <p><strong>{prompt.title}</strong> hasn’t started yet. What now?</p>
      <form action={answerPrompt} className="mt-3 flex flex-wrap items-center gap-2">
        <Hidden values={{ id: prompt.actionId }} />
        <button name="choice" value="minimum" className="btn-small">Do the minimum</button>
        <button name="choice" value="skip" className="btn-small">Skip today</button>
        <input type="time" name="startTime" aria-label="New start time" defaultValue={prompt.backupTime} className="field !w-auto" />
        <button name="choice" value="move" className="btn-small">Move</button>
      </form>
    </div>
  );
}

export default function TodayView({ date, today, actions, streaks, paused, restDay, prompts, event, preview, next, weekActions }) {
  const isToday = date === today;
  const must = actions.filter((a) => a.priority === 'must');
  const complete = must.length > 0 && must.every((a) => COUNTED.includes(a.status));
  const done = actions.filter((a) => COUNTED.includes(a.status)).length;
  const sorted = [...actions].sort((a, b) => (a.startTime || '99').localeCompare(b.startTime || '99'));
  return (
    <>
      <PageHeader title={isToday ? 'Today' : 'Past check-in'} subtitle={formatDay(date)}>
        <div className="flex gap-2">
          {date > addDays(today, -7) && <Link className="btn-small" href={`/?date=${addDays(date, -1)}`}>← Previous day</Link>}
          {!isToday && <Link className="btn-small" href="/">Back to today</Link>}
        </div>
      </PageHeader>
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          {complete && <p className="pop rounded-card bg-mint p-5 text-lg font-bold text-mint-ink">🎉 Day complete. Every must-do is done.</p>}
          {paused && isToday && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-card bg-sky p-5 text-sky-ink">
              <p><strong>Day paused.</strong> Your streak is protected.</p>
              <form action={resumeDay}><button className="btn-ghost">Resume day</button></form>
            </div>
          )}
          {restDay && <p className="rounded-card bg-sky p-5 text-sky-ink"><strong>Rest day.</strong> Anything you do is a bonus.</p>}
          {isToday && actions.length > 0 && (
            <div className="flex flex-wrap gap-2" aria-label="Something came up?">
              {Object.entries(EVENT_LABELS).map(([key, label]) => <Link key={key} href={`/?event=${key}`} className="btn-soft">{label}</Link>)}
            </div>
          )}
          {isToday && event && <Preview event={event} preview={preview} next={next && { action: next, today }} />}
          {prompts.map((p) => <Prompt key={p.kind + p.actionId} prompt={p} />)}
          {actions.length > 0 && (
            <div>
              <p className="mb-1 text-muted">{done} of {actions.length} done</p>
              <Progress value={done} max={actions.length} label="Actions done" />
            </div>
          )}
          {sorted.map((a) => <ActionCard key={a.id} action={a} />)}
          {!actions.length && (
            <div className="card text-center">
              <p className="mb-3">Nothing planned for this day.</p>
              <Link href="/week" className="btn-primary">Plan the week</Link>
            </div>
          )}
        </div>
        <aside className="space-y-4">
          <div className="rounded-card bg-peach p-6 text-peach-ink">
            <p className="font-semibold">Current streak</p>
            <p className="font-display text-4xl font-bold">{streaks.current} {streaks.current === 1 ? 'day' : 'days'}</p>
            <p>Best {streaks.best} · {streaks.freezes} {streaks.freezes === 1 ? 'freeze' : 'freezes'} saved · {streaks.weekly} wk</p>
          </div>
          <div className="card">
            <h2 className="mb-3 text-lg font-bold">This week</h2>
            <ol className="flex h-28 items-end gap-2">
              {weekDays(weekStart(today)).map((d, i) => {
                const list = weekActions.filter((a) => a.date === d);
                const n = list.filter((a) => COUNTED.includes(a.status)).length;
                return (
                  <li key={d} className="flex flex-1 flex-col items-center gap-1" title={`${n} of ${list.length} done`}>
                    <span className="flex h-20 w-full items-end rounded-lg bg-line">
                      <span className="w-full rounded-lg bg-[#8b76e0]" style={{ height: list.length ? `${(n / list.length) * 100}%` : 0 }} />
                    </span>
                    <span className={`text-xs ${d === today ? 'font-bold' : 'text-muted'}`}>{DAY_NAMES[i]}</span>
                    <span className="sr-only">{n} of {list.length} done</span>
                  </li>
                );
              })}
            </ol>
          </div>
        </aside>
      </div>
    </>
  );
}
