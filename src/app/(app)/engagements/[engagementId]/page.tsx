import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  getEngagement,
  getEngagementFormOptions,
} from "@/modules/engagements/queries";
import { OverviewTab } from "@/modules/engagements/components/overview-tab";
import { RcmTab } from "@/modules/engagements/components/rcm-tab";
import { ScopeTab } from "@/modules/engagements/components/scope-tab";
import { WorkpapersTab } from "@/modules/engagements/components/workpapers-tab";
import { WorkProgramTab } from "@/modules/engagements/components/work-program-tab";

export const metadata = { title: "Engagement" };

export default async function EngagementPage({
  params,
}: {
  params: Promise<{ engagementId: string }>;
}) {
  const { engagementId } = await params;
  const [engagement, options] = await Promise.all([
    getEngagement(engagementId),
    getEngagementFormOptions(),
  ]);
  if (!engagement) notFound();

  return (
    <>
      <div>
        <Button variant="ghost" size="sm" render={<Link href="/engagements" />}>
          <ArrowLeft className="size-4" /> Engagements
        </Button>
      </div>
      <PageHeader
        title={engagement.title}
        description={`${engagement.entityName}${engagement.leadName ? ` · led by ${engagement.leadName}` : ""}`}
        standards={["13.3", "13.6", "14.6"]}
      />
      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="scope">Scope</TabsTrigger>
          <TabsTrigger value="rcm">RCM ({engagement.rcm.length})</TabsTrigger>
          <TabsTrigger value="program">
            Work Program ({engagement.steps.length})
          </TabsTrigger>
          <TabsTrigger value="workpapers">
            Workpapers ({engagement.workpapers.length})
          </TabsTrigger>
        </TabsList>
        <TabsContent value="overview">
          <OverviewTab engagement={engagement} teamUsers={options.teamUsers} />
        </TabsContent>
        <TabsContent value="scope">
          <ScopeTab
            engagementId={engagement.id}
            scope={engagement.scope}
          />
        </TabsContent>
        <TabsContent value="rcm">
          <RcmTab engagementId={engagement.id} rows={engagement.rcm} />
        </TabsContent>
        <TabsContent value="program">
          <WorkProgramTab
            engagementId={engagement.id}
            program={engagement.program}
            steps={engagement.steps}
            templates={options.templates}
            teamUsers={options.teamUsers}
          />
        </TabsContent>
        <TabsContent value="workpapers">
          <WorkpapersTab
            engagementId={engagement.id}
            workpapers={engagement.workpapers}
            steps={engagement.steps}
          />
        </TabsContent>
      </Tabs>
    </>
  );
}
