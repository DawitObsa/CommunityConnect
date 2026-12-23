import { StatusBadge } from "@/components/ui/StatusBadge";
import { roadmapModules } from "@/lib/roadmap";

export function RoadmapList() {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {roadmapModules.map((module) => (
        <li
          key={module.title}
          className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-semibold text-slate-900">{module.title}</h3>
            <StatusBadge tone="neutral">Planned</StatusBadge>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{module.summary}</p>
        </li>
      ))}
    </ul>
  );
}
