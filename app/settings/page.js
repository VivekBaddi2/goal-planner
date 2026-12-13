import { PageHeader } from '@/components/ui';
import LiveClock from '@/components/LiveClock';
import { requireUser } from '@/lib/data';
import { logout, saveSettings } from '@/app/actions';
import { DAY_NAMES } from '@/lib/dates';

export default async function SettingsPage() {
  const user = await requireUser();
  return (
    <div className="mx-auto max-w-xl">
      <LiveClock timeZone={user.timeZone} />
      <PageHeader title="Settings" subtitle={user.email} />
      <form action={saveSettings} className="card flex flex-col gap-4">
        <label className="label">Name<input name="name" defaultValue={user.name} maxLength={60} className="field" /></label>
        <fieldset>
          <legend className="mb-1 text-xs font-semibold text-muted">Rest days (they never break a streak)</legend>
          <div className="flex flex-wrap gap-3">
            {DAY_NAMES.map((d, i) => <label key={d} className="flex items-center gap-1"><input type="checkbox" name="restDays" value={i} defaultChecked={user.restDays.includes(i)} />{d}</label>)}
          </div>
        </fieldset>
        <p className="text-muted">Time zone: {user.timeZone} (taken from your browser)</p>
        <button className="btn-primary">Save</button>
      </form>
      <form action={logout} className="mt-4"><button className="btn-ghost">Sign out</button></form>
    </div>
  );
}
