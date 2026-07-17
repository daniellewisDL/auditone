import { PageHeader } from "@/components/page-header";
import { ModulePlaceholder } from "@/components/module-placeholder";

export const metadata = { title: "Issues" };

export default function IssuesPage() {
  return (
    <>
      <PageHeader
        title="Issues & Exceptions"
        description="Findings with condition / criteria / cause / effect, recommendations, remediation tracking, and verification."
        standards={["14.3", "14.4", "15.2"]}
      />
      <ModulePlaceholder note="Issue lifecycle, the auditee portal, remediation evidence, and aging dashboards land in Phase 5." />
    </>
  );
}
