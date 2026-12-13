export function PageHeader({ title, subtitle, children }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-3xl font-bold md:text-4xl">{title}</h1>
        {subtitle && <p className="mt-1 text-base text-muted">{subtitle}</p>}
      </div>
      {children}
    </header>
  );
}

export function ErrorNote({ message }) {
  if (!message) return null;
  return <p role="alert" className="mb-4 rounded-card bg-rose px-4 py-3 font-semibold text-rose-ink">{message}</p>;
}

export function Progress({ value, max, label }) {
  const percent = max ? Math.round((value / max) * 100) : 0;
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="h-3 rounded-full bg-line">
      <div className="h-3 rounded-full bg-[#8b76e0] transition-all" style={{ width: `${percent}%` }} />
    </div>
  );
}

export function Hidden({ values }) {
  return Object.entries(values).map(([name, value]) => <input key={name} type="hidden" name={name} value={value ?? ''} />);
}
