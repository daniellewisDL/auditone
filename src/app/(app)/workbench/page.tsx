import { PageHeader } from "@/components/page-header";
import { ModulePlaceholder } from "@/components/module-placeholder";

export const metadata = { title: "Workbench" };

export default function WorkbenchPage() {
  return (
    <>
      <PageHeader
        title="Data Testing Workbench"
        description="Upload extracts, profile them, run SQL tests, and link results into engagement workpapers."
        standards={["14.1", "10.3"]}
      />
      <ModulePlaceholder note="Dataset upload, profiling, the DuckDB SQL editor, and saved tests land in Phase 7." />
    </>
  );
}
