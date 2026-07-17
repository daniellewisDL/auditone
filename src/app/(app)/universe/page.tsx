import { PageHeader } from "@/components/page-header";
import { ModulePlaceholder } from "@/components/module-placeholder";

export const metadata = { title: "Audit Universe" };

export default function UniversePage() {
  return (
    <>
      <PageHeader
        title="Audit Universe"
        description="Auditable entities in a division → process → entity hierarchy, with profiles and business context."
        standards={["9.1"]}
      />
      <ModulePlaceholder note="Entity hierarchy tree and entity profiles land in Phase 1." />
    </>
  );
}
