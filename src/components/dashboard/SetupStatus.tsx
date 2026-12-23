import { StatusBadge } from "@/components/ui/StatusBadge";
import { setupItems } from "@/lib/setup";

export function SetupStatus() {
  return (
    <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white shadow-sm">
      {setupItems.map((item) => (
        <li key={item.name} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-medium text-slate-900">{item.name}</p>
            <p className="text-sm text-slate-600">{item.detail}</p>
          </div>
          <StatusBadge tone={item.complete ? "success" : "warning"}>
            {item.complete ? "Complete" : "Pending"}
          </StatusBadge>
        </li>
      ))}
    </ul>
  );
}
