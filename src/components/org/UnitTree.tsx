import { updateUnit, createUnit } from "@/app/(dashboard)/organizations/actions";
import { Button } from "@/components/auth/Form";
import { Hidden, inputClass } from "@/components/org/Ui";
import type { Unit } from "@/lib/org/data";

export function AddUnit({ orgId, parentId, label }: { orgId: string; parentId?: string; label: string }) {
  return (
    <form action={createUnit} className="flex flex-wrap items-center gap-2">
      <Hidden values={{ orgId, parentId: parentId ?? "" }} />
      <input name="name" required maxLength={120} aria-label={label} placeholder={label} className={inputClass} />
      <Button>Add</Button>
    </form>
  );
}

export function UnitTree({ units, orgId, admin, subClan }: { units: Unit[]; orgId: string; admin: boolean; subClan: string }) {
  const children = (parent: string | null) => units.filter((unit) => unit.parent_id === parent);
  const render = (unit: Unit) => (
    <li key={unit.id} className="space-y-2 border-l-2 border-slate-200 pl-3">
      <p className="break-words font-medium">
        {unit.name}
        {!unit.is_active && <span className="ml-2 text-sm font-normal text-slate-600">(inactive)</span>}
      </p>
      {admin && (
        <div className="flex flex-wrap gap-2">
          <form action={updateUnit} className="flex flex-wrap gap-2">
            <Hidden values={{ orgId, unitId: unit.id }} />
            <input name="name" required maxLength={120} defaultValue={unit.name} aria-label={`New name for ${unit.name}`} className={inputClass} />
            <button className="text-sm underline">Rename</button>
          </form>
          <form action={updateUnit}>
            <Hidden values={{ orgId, unitId: unit.id, isActive: String(!unit.is_active) }} />
            <button className="py-2 text-sm underline">{unit.is_active ? "Deactivate" : "Reactivate"}</button>
          </form>
        </div>
      )}
      {unit.parent_id === null && (
        <>
          <ul className="space-y-3">{children(unit.id).map(render)}</ul>
          {admin && unit.is_active && <AddUnit orgId={orgId} parentId={unit.id} label={`New ${subClan} in ${unit.name}`} />}
        </>
      )}
    </li>
  );
  return <ul className="space-y-4">{children(null).map(render)}</ul>;
}
