import { PageHeader } from "@/components/page-header";
import { ModulePlaceholder } from "@/components/module-placeholder";

export const metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Cross-module view of risk, plan progress, engagement status, and issue aging."
        standards={["12.2"]}
      />
      <ModulePlaceholder note="The dashboard lights up as modules come online: risk heatmap, plan progress, issue aging, and engagement status." />
    </>
  );
}
