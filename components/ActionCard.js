import { checkIn } from '@/app/actions';
import { Hidden } from './ui';
import { MISS_REASONS } from '@/lib/reports';

export const STATUS = {
  pending: null,
  done: ['✓ Done', 'bg-mint text-mint-ink'],
  minimum: ['◐ Minimum done', 'bg-butter text-butter-ink'],
  partial: ['◔ Partial', 'bg-sky text-sky-ink'],
  missed: ['✕ Missed', 'bg-rose text-rose-ink'],
  skipped: ['→ Skipped', 'bg-rose text-rose-ink'],
};

export const timeLabel = (a) => (a.startTime ? `${a.startTime}${a.endTime ? ` to ${a.endTime}` : ''}` : 'Any time');

export default function ActionCard({ action }) {
  const status = STATUS[action.status];
  const button = (value, label, style = 'btn-small') => (
    <form action={checkIn}>
      <Hidden values={{ id: action.id, status: value }} />
      <button className={style}>{label}</button>
    </form>
  );
  return (
    <article className="card flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-bold">{action.useMinimum ? action.minimum : action.title}</h3>
          <p className="text-muted">
            {timeLabel(action)}
            {action.useMinimum ? ` · minimum version of "${action.title}"` : action.minimum && ` · minimum: ${action.minimum}`}
          </p>
        </div>
        <div className="flex gap-2">
          {action.bonus && <span className="chip bg-sky text-sky-ink">Bonus</span>}
          {status
            ? <span className={`chip pop ${status[1]}`}>{status[0]}</span>
            : <span className={`chip ${action.priority === 'must' ? 'bg-lavender text-lavender-ink' : 'bg-line text-muted'}`}>{action.priority === 'must' ? 'Must do' : 'Optional'}</span>}
        </div>
      </div>
      {action.status === 'pending' ? (
        <div className="flex flex-wrap items-center gap-2">
          {button(action.useMinimum ? 'minimum' : 'done', '✓ Done', 'btn-primary')}
          {!action.useMinimum && action.minimum && button('minimum', 'Did the minimum', 'btn-soft')}
          <details className="w-full sm:w-auto">
            <summary className="btn-small list-none">Didn’t finish</summary>
            <form action={checkIn} className="mt-2 flex flex-wrap gap-2">
              <Hidden values={{ id: action.id }} />
              <select name="missReason" aria-label="Reason" className="field !w-auto">
                {Object.entries(MISS_REASONS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <button name="status" value="partial" className="btn-small">Partial</button>
              <button name="status" value="missed" className="btn-small">Missed</button>
              <button name="status" value="skipped" className="btn-small">Skip</button>
            </form>
          </details>
        </div>
      ) : (
        <div>{button('pending', 'Undo')}</div>
      )}
    </article>
  );
}
