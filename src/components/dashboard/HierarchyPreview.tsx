import { hierarchyLevels } from "@/lib/terminology";

export function HierarchyPreview() {
  return (
    <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      {hierarchyLevels.map((level, index) => (
        <li key={level.key} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:last:col-span-2 lg:last:col-span-1">
          <span className="text-xs font-semibold text-brand-600">Level {index + 1}</span>
          <p className="mt-1 font-semibold text-slate-900">{level.label}</p>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">{level.description}</p>
        </li>
      ))}
    </ol>
  );
}
