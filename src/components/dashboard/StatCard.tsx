interface StatCardProps {
  label: string;
  /** Null means no data source is connected yet, so a placeholder is shown. */
  value: number | null;
  helper: string;
}

export function StatCard({ label, value, helper }: StatCardProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
        {value ?? "—"}
        {value === null ? <span className="sr-only"> (not yet connected)</span> : null}
      </p>
      <p className="mt-1 text-xs text-slate-500">{helper}</p>
    </div>
  );
}
