import RuleForm from '../RuleForm';
import { PageHeader, ErrorNote, Hidden } from '../ui';
import { deleteRule } from '@/app/actions';
import { RESPONSES, TRIGGERS } from '@/lib/rules';

export default function RulesView({ rules, dailies, error }) {
  return (
    <>
      <PageHeader title="If-then rules" subtitle="Decide now what you will do when the day goes differently." />
      <ErrorNote message={error} />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <ul className="space-y-3">
          {rules.map((r) => (
            <li key={r.id} className="flex items-start justify-between gap-3 rounded-card bg-butter p-5 text-butter-ink">
              <div>
                <p className="font-bold">If {TRIGGERS[r.trigger].toLowerCase()}{r.notStartedBy && ` (${r.notStartedBy})`}</p>
                <p>Then {RESPONSES[r.response].toLowerCase()}{r.backupTime && ` (${r.backupTime})`}</p>
                <p className="text-xs">{r.goalId ? dailies.find((d) => d.id === r.goalId)?.title ?? 'One action' : 'Every action'}</p>
              </div>
              <form action={deleteRule}><Hidden values={{ id: r.id }} /><button className="btn-small" aria-label={`Delete rule: ${TRIGGERS[r.trigger]}`}>Delete</button></form>
            </li>
          ))}
          {!rules.length && <li className="card">No rules yet. “Sick or travelling” works even without one.</li>}
        </ul>
        <RuleForm dailies={dailies} />
      </div>
    </>
  );
}
