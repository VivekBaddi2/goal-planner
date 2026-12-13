import { CompletionBars, GoalLine, ReasonDonut } from '../Charts';
import { PageHeader } from '../ui';
import { formatDay, DAY_NAMES } from '@/lib/dates';
import { TRIGGERS } from '@/lib/rules';

// One hue, light to dark, for both heatmaps.
const shade = (p) => (p == null ? '#F3F1F7' : p === 0 ? '#E4DDFA' : p < 50 ? '#C3B5F2' : p < 100 ? '#8B76E0' : '#4B3799');
const onShade = (p) => (p != null && p >= 50 ? '#FFFFFF' : '#2B2A3A');
const day = (d) => formatDay(d, { day: 'numeric', month: 'short' });

const Card = ({ title, note, children, className = '' }) => (
  <section className={`card min-w-0 ${className}`}>
    <h2 className="text-lg font-bold">{title}</h2>
    {note && <p className="mb-3 text-muted">{note}</p>}
    {children}
  </section>
);

const Stat = ({ label, value, tone }) => (
  <div className={`rounded-card p-5 ${tone}`}>
    <p className="font-semibold">{label}</p>
    <p className="font-display text-3xl font-bold">{value}</p>
  </div>
);

export default function ReportsView({ streaks, total, done, daily, weekly, heat, grid, reasons, progress, rules }) {
  const missed = reasons.reduce((sum, r) => sum + r.count, 0);
  return (
    <>
      <PageHeader title="Reports" subtitle="What is working, and what keeps getting in the way." />
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Completion" value={total ? `${Math.round((done / total) * 100)}%` : '–'} tone="bg-lavender text-lavender-ink" />
        <Stat label="Actions done" value={done} tone="bg-mint text-mint-ink" />
        <Stat label="Current streak" value={`${streaks.current} d`} tone="bg-peach text-peach-ink" />
        <Stat label="Best streak" value={`${streaks.best} d`} tone="bg-peach text-peach-ink" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Daily completion" note="Last 14 days"><CompletionBars label="Done" data={daily.map((d) => ({ label: d.date.slice(8), percent: d.percent }))} /></Card>
        <Card title="Weekly completion" note="Last 8 weeks, by week start"><CompletionBars label="Done" data={weekly.map((w) => ({ label: day(w.week), percent: w.percent }))} /></Card>
        <Card title="Progress to end goal" note="Steps finished against an even pace to the deadline" className="lg:col-span-2">
          {progress.length ? <GoalLine data={progress.map((p) => ({ ...p, label: day(p.date) }))} /> : <p>Add an end goal with steps to see this.</p>}
        </Card>
        <Card title="Consistency" note="Last 26 weeks. Darker means more done." className="lg:col-span-2">
          <div className="overflow-x-auto" tabIndex={0}>
            <div className="flex gap-1">
              {heat.map((week) => (
                <div key={week[0].date} className="flex flex-col gap-1">
                  {week.map((c) => <span key={c.date} title={c.future ? '' : `${day(c.date)}: ${c.percent == null ? 'nothing planned' : `${c.percent}% done`}`} className="size-4 rounded" style={{ background: c.future ? 'transparent' : shade(c.percent) }} />)}
                </div>
              ))}
            </div>
          </div>
          <p className="mt-2 flex items-center gap-1 text-xs text-muted">None {[null, 0, 25, 75, 100].map((p) => <span key={String(p)} className="size-3 rounded" style={{ background: shade(p) }} />)} All</p>
        </Card>
        <Card title="Why actions were missed" note={`${missed} not finished`}>
          {missed ? <ReasonDonut data={reasons} /> : <p>Nothing missed so far.</p>}
        </Card>
        <Card title="Best day and time" note="Share of actions done. A dash means nothing planned.">
          <div className="overflow-x-auto" tabIndex={0}>
            <table className="w-full border-separate border-spacing-1 text-center text-xs">
              <thead><tr><td />{DAY_NAMES.map((d) => <th key={d} scope="col">{d}</th>)}</tr></thead>
              <tbody>
                {grid.map((row) => (
                  <tr key={row.slot}>
                    <th scope="row" className="pr-1 text-left">{row.slot}</th>
                    {row.cells.map((c) => <td key={c.day} title={`${c.total} actions`} className="rounded-lg py-2" style={{ background: shade(c.percent), color: onShade(c.percent) }}>{c.percent == null ? '–' : `${c.percent}%`}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <Card title="If-then rules" note="Helped means the changed action still got done." className="lg:col-span-2">
          {rules.length ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {rules.map((r) => (
                <div key={r.trigger} className="rounded-card bg-butter p-4 text-butter-ink">
                  <p className="font-bold">{TRIGGERS[r.trigger]}</p>
                  <p>{r.trigger === 'sick_travel' ? `Protected your streak ${r.fired}×` : `Used ${r.fired}× · helped ${r.helped} of ${r.affected} actions`}</p>
                </div>
              ))}
            </div>
          ) : <p>No rules have been used yet.</p>}
        </Card>
      </div>
    </>
  );
}
