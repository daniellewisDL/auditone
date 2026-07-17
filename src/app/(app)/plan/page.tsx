import { PageHeader } from "@/components/page-header";
import { ModulePlaceholder } from "@/components/module-placeholder";

export const metadata = { title: "Audit Plan" };

export default function PlanPage() {
  return (
    <>
      <PageHeader
        title="Audit Plan"
        description="Dynamic, risk-based annual plan with quarterly amendments, version history, and team capacity."
        standards={["9.4", "10.2"]}
      />
      <ModulePlaceholder note="Plan builder, snapshot-on-approval versioning, and the capacity view land in Phase 3." />
    </>
  );
}
