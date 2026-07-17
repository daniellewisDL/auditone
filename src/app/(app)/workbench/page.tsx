import { PageHeader } from "@/components/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  listDatasets,
  listSavedTests,
  listWorkpapersForLinking,
} from "@/modules/workbench/queries";
import { DatasetsTab } from "@/modules/workbench/components/datasets-tab";
import { SqlTab } from "@/modules/workbench/components/sql-tab";

export const metadata = { title: "Workbench" };

export default async function WorkbenchPage() {
  const [datasets, tests, workpapers] = await Promise.all([
    listDatasets(),
    listSavedTests(),
    listWorkpapersForLinking(),
  ]);

  return (
    <>
      <PageHeader
        title="Data Testing Workbench"
        description="Upload extracts, profile them, run SQL tests, and link results into engagement workpapers."
        standards={["14.1", "10.3"]}
      />
      <Tabs defaultValue="datasets">
        <TabsList>
          <TabsTrigger value="datasets">Datasets ({datasets.length})</TabsTrigger>
          <TabsTrigger value="sql">SQL & Tests ({tests.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="datasets">
          <DatasetsTab
            datasets={datasets.map((d) => ({
              id: d.id,
              name: d.name,
              viewName: d.viewName,
              rowCount: d.rowCount,
              ingestStatus: d.ingestStatus,
              ingestError: d.ingestError,
              createdAt: d.createdAt.toISOString(),
            }))}
          />
        </TabsContent>
        <TabsContent value="sql">
          <SqlTab
            tests={tests.map((t) => ({
              id: t.id,
              name: t.name,
              description: t.description,
              sqlText: t.sqlText,
            }))}
            datasets={datasets
              .filter((d) => d.ingestStatus === "ready")
              .map((d) => ({ viewName: d.viewName, name: d.name }))}
            workpapers={workpapers}
          />
        </TabsContent>
      </Tabs>
    </>
  );
}
