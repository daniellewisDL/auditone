import { PageHeader } from "@/components/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  listAssessmentsForPeriod,
  listKris,
  listRiskFactors,
  listScalesForRisk,
} from "@/modules/risk/queries";
import { AssessmentsTab } from "@/modules/risk/components/assessments-tab";
import { FactorsTab } from "@/modules/risk/components/factors-tab";
import { KrisTab } from "@/modules/risk/components/kris-tab";
import { listEntities } from "@/modules/universe/queries";

export const metadata = { title: "Risk Assessment" };

function defaultPeriod(): string {
  const now = new Date();
  return `${now.getFullYear()}-Q${Math.floor(now.getMonth() / 3) + 1}`;
}

export default async function RiskPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>;
}) {
  const { period: rawPeriod } = await searchParams;
  const period =
    rawPeriod && /^\d{4}(-Q[1-4])?$/.test(rawPeriod) ? rawPeriod : defaultPeriod();

  const [factors, assessments, kriList, scales, entityRows] = await Promise.all([
    listRiskFactors(),
    listAssessmentsForPeriod(period),
    listKris(),
    listScalesForRisk(),
    listEntities(),
  ]);

  return (
    <>
      <PageHeader
        title="Risk Assessment"
        description="Score entities against weighted risk factors, monitor KRIs, and refresh quarterly."
        standards={["9.1", "9.4"]}
      />
      <Tabs defaultValue="assessments">
        <TabsList>
          <TabsTrigger value="assessments">Assessments</TabsTrigger>
          <TabsTrigger value="factors">Risk Factors</TabsTrigger>
          <TabsTrigger value="kris">KRIs</TabsTrigger>
        </TabsList>
        <TabsContent value="assessments">
          <AssessmentsTab period={period} rows={assessments} factors={factors} />
        </TabsContent>
        <TabsContent value="factors">
          <FactorsTab factors={factors} scales={scales} />
        </TabsContent>
        <TabsContent value="kris">
          <KrisTab
            kris={kriList}
            entities={entityRows.map((e) => ({ id: e.id, name: e.name }))}
          />
        </TabsContent>
      </Tabs>
    </>
  );
}
