import { PageHeader, ErrorNote, Progress, Hidden } from '../ui';
import { addStep, closeEndGoal, createEndGoal, deleteGoal, moveStep, toggleStep } from '@/app/actions';
import { addDays, diffDays, formatDay } from '@/lib/dates';

const short = { day: 'numeric', month: 'short', year: 'numeric' };

function NewGoal({ today }) {
  return (
    <form action={createEndGoal} className="card mx-auto flex max-w-xl flex-col gap-4">
      <h2 className="text-xl font-bold">Set your end goal</h2>
      <label className="label">What do you want to achieve?<input name="title" required maxLength={140} className="field" placeholder="Launch my portfolio site" /></label>
      <label className="label">Deadline<input type="date" name="deadline" required min={addDays(today, 1)} className="field" /></label>
      <label className="label">Steps, one per line<textarea name="steps" rows={5} className="field" placeholder={'Pick projects\nDesign pages\nBuild\nPublish'} /></label>
      <button className="btn-primary">Create goal</button>
    </form>
  );
}

export default function GoalsView({ goal, steps, past, today, error }) {
  const done = steps.filter((s) => s.doneDate).length;
  const left = goal ? diffDays(today, goal.deadline) : 0;
  return (
    <>
      <PageHeader title="Goals" subtitle="One end goal, broken into ordered steps." />
      <ErrorNote message={error} />
      {!goal ? <NewGoal today={today} /> : (
        <div className="space-y-4">
          <section className="rounded-card bg-lavender p-6 text-lavender-ink">
            <h2 className="text-2xl font-bold">{goal.title}</h2>
            <p className="mb-3">Due {formatDay(goal.deadline, short)} · {left >= 0 ? `${left} days left` : `${-left} days overdue`} · {done} of {steps.length} steps</p>
            <Progress value={done} max={steps.length} label="Steps done" />
          </section>
          <ol className="space-y-2">
            {steps.map((s, i) => (
              <li key={s.id} className="card flex flex-wrap items-center gap-3 !py-3">
                <form action={toggleStep}>
                  <Hidden values={{ id: s.id }} />
                  <button aria-label={`${s.doneDate ? 'Reopen' : 'Complete'} ${s.title}`} className={`size-11 cursor-pointer rounded-full font-bold ${s.doneDate ? 'bg-mint text-mint-ink' : 'border border-line'}`}>{s.doneDate ? '✓' : i + 1}</button>
                </form>
                <span className={`min-w-0 flex-1 font-semibold ${s.doneDate ? 'text-muted line-through' : ''}`}>{s.title}</span>
                <div className="flex gap-1">
                  {[['up', '↑', i === 0], ['down', '↓', i === steps.length - 1]].map(([direction, arrow, off]) => (
                    <form action={moveStep} key={direction}>
                      <Hidden values={{ id: s.id, direction }} />
                      <button disabled={off} aria-label={`Move ${s.title} ${direction}`} className="btn-small disabled:opacity-30">{arrow}</button>
                    </form>
                  ))}
                  <details className="relative">
                    <summary className="btn-small list-none" aria-label={`Delete ${s.title}`}>✕</summary>
                    <form action={deleteGoal} className="absolute right-0 z-10 mt-1 w-56 card !p-3">
                      <Hidden values={{ id: s.id }} />
                      <p className="mb-2">Also removes its weekly plans. Past check-ins stay.</p>
                      <button className="btn-small text-rose-ink">Delete step</button>
                    </form>
                  </details>
                </div>
              </li>
            ))}
          </ol>
          <form action={addStep} className="flex gap-2">
            <Hidden values={{ goalId: goal.id }} />
            <input name="title" required maxLength={140} aria-label="New step" placeholder="Add a step" className="field" />
            <button className="btn-soft">Add</button>
          </form>
          <form action={closeEndGoal} className="flex flex-wrap gap-2 pt-4">
            <Hidden values={{ id: goal.id }} />
            <button name="status" value="done" className="btn-ghost">Mark goal achieved</button>
            <button name="status" value="archived" className="btn-ghost">Archive goal</button>
          </form>
        </div>
      )}
      {past.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-2 text-lg font-bold">Past goals</h2>
          <ul className="space-y-2">{past.map((g) => <li key={g.id} className="card flex justify-between !py-3"><span>{g.title}</span><span className={`chip ${g.status === 'done' ? 'bg-mint text-mint-ink' : 'bg-line text-muted'}`}>{g.status === 'done' ? '✓ Achieved' : 'Archived'}</span></li>)}</ul>
        </section>
      )}
    </>
  );
}
