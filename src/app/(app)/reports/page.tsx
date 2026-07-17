import { PageHeader } from "@/components/page-header";
import { ModulePlaceholder } from "@/components/module-placeholder";

export const metadata = { title: "Reports" };

export default function ReportsPage() {
  return (
    <>
      <PageHeader
        title="Reports"
        description="Block-based report builder pulling live engagement data, with AI drafting, sign-off, and PDF / Word issuance."
        standards={["15.1", "11.3"]}
      />
      <ModulePlaceholder note="The report builder, AI-drafted sections, versioned sign-off, and PDF/docx export land in Phase 6." />
    </>
  );
}
