import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  getCapacity,
  getPlanForYear,
  listEntitiesWithLatestScore,
  listPlanVersions,
  listPlanYears,
} from "@/modules/plan/queries";
import { CapacityTab } from "@/modules/plan/components/capacity-tab";
import { CreatePlanCard } from "@/modules/plan/components/create-plan-card";
import { PlanItemsTab } from "@/modules/plan/components/plan-items-tab";
import { VersionsTab } from "@/modules/plan/components/versions-tab";

export const metadata = { title: "Audit Plan" };

export default async function PlanPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string }>;
}) {
  const { year: rawYear } = await searchParams;
  const year = rawYear && /^\d{4}$/.test(rawYear) ? Number(rawYear) : new Date().getFullYear();

  const [planData, years] = await Promise.all([getPlanForYear(year), listPlanYears()]);

  if (!planData) {
    return (
      <>
        <PageHeader
          title={`Audit Plan ${year}`}
          description="Dynamic, risk-based annual plan with amendments, version history, and team capacity."
          standards={["9.4", "10.2"]}
        />
        <CreatePlanCard year={year} existingYears={years} />
      </>
    );
  }

  const { plan, items } = planData;
  const [versions, entityOptions, capacity] = await Promise.all([
    listPlanVersions(plan.id),
    listEntitiesWithLatestScore(),
    getCapacity(plan.id),
  ]);

  return (
    <>
      <PageHeader
        title={`Audit Plan ${year}`}
        description={plan.title}
        standards={["9.4", "10.2"]}
        actions={
          <Badge variant={plan.status === "approved" ? "default" : "secondary"}>
            {plan.status}
            {versions.length > 0 && ` · v${versions[0].versionNo}`}
          </Badge>
        }
      />
      <Tabs defaultValue="items">
        <TabsList>
          <TabsTrigger value="items">Plan Items</TabsTrigger>
          <TabsTrigger value="versions">Versions ({versions.length})</TabsTrigger>
          <TabsTrigger value="capacity">Capacity</TabsTrigger>
        </TabsList>
        <TabsContent value="items">
          <PlanItemsTab
            plan={{ id: plan.id, status: plan.status }}
            items={items}
            entityOptions={entityOptions}
          />
        </TabsContent>
        <TabsContent value="versions">
          <VersionsTab versions={versions} />
        </TabsContent>
        <TabsContent value="capacity">
          <CapacityTab
            items={items.map((i) => ({ id: i.id, title: i.title }))}
            teamUsers={capacity.teamUsers}
            allocations={capacity.allocations}
          />
        </TabsContent>
      </Tabs>
    </>
  );
}
