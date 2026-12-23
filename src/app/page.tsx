import { RoadmapList } from "@/components/dashboard/RoadmapList";
import { HierarchyPreview } from "@/components/dashboard/HierarchyPreview";
import { SetupStatus } from "@/components/dashboard/SetupStatus";
import { StatCard } from "@/components/dashboard/StatCard";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { siteConfig } from "@/lib/config/site";
import { getLevel } from "@/lib/terminology";

export default function OverviewPage() {
  const clan = getLevel("clan").plural;
  const subClan = getLevel("subClan").plural;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-10 px-4 py-8 sm:px-6 lg:px-8">
      <header>
        <p className="text-sm font-medium text-brand-600">{siteConfig.tagline}</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">Overview</h1>
        <p className="mt-2 max-w-2xl text-slate-600">
          Welcome to {siteConfig.name}, a secure platform for organizing clans, families and members.
          Member records are not yet connected, so figures are shown as placeholders.
        </p>
      </header>

      <section aria-labelledby="stats-heading">
        <h2 id="stats-heading" className="sr-only">
          Key figures
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label={`Total ${getLevel("member").plural}`}
            value={null}
            helper="Available once the data layer is connected."
          />
          <StatCard
            label={`${clan} & ${subClan}`}
            value={null}
            helper="Available once the data layer is connected."
          />
          <StatCard
            label={`Registered ${getLevel("family").plural}`}
            value={null}
            helper="Available once the data layer is connected."
          />
          <StatCard label="Pending approvals" value={null} helper="Available once the approval workflow exists." />
        </div>
      </section>

      <section aria-labelledby="hierarchy-heading">
        <SectionHeading
          id="hierarchy-heading"
          title="Organizational hierarchy"
          description="Default terminology. The organization's official structure and terms will take priority."
        />
        <HierarchyPreview />
      </section>

      <section aria-labelledby="roadmap-heading">
        <SectionHeading
          id="roadmap-heading"
          title="Planned capabilities"
          description="Modules planned for later development phases. None are implemented yet."
        />
        <RoadmapList />
      </section>

      <section aria-labelledby="setup-heading">
        <SectionHeading id="setup-heading" title="Setup status" />
        <SetupStatus />
      </section>

      <footer className="border-t border-slate-200 pt-6 text-xs text-slate-600">
        {siteConfig.name} v{siteConfig.version}. Membership data is private by default.
      </footer>
    </div>
  );
}
