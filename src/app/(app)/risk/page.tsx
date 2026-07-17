import { PageHeader } from "@/components/page-header";
import { ModulePlaceholder } from "@/components/module-placeholder";

export const metadata = { title: "Risk Assessment" };

export default function RiskPage() {
  return (
    <>
      <PageHeader
        title="Risk Assessment"
        description="Score entities against weighted risk factors, track KRIs, and run quarterly refresh cycles."
        standards={["9.1", "9.4"]}
      />
      <ModulePlaceholder note="Risk factors, entity scoring, KRIs, and refresh cycles land in Phase 2." />
    </>
  );
}
