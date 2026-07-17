import { PageHeader } from "@/components/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { requireTeamUser } from "@/server/auth/authorize";
import { roleHasPermission } from "@/lib/permissions";
import {
  getAiSettingsForUi,
  getAppSettings,
  listRatingSchemes,
  listRiskScales,
  listTemplates,
  listUsers,
} from "@/modules/admin/queries";
import { AiTab } from "@/modules/admin/components/ai-tab";
import { OrgTab } from "@/modules/admin/components/org-tab";
import { RatingsTab } from "@/modules/admin/components/ratings-tab";
import { ScalesTab } from "@/modules/admin/components/scales-tab";
import { TemplatesTab } from "@/modules/admin/components/templates-tab";
import { UsersTab } from "@/modules/admin/components/users-tab";
import { ModulePlaceholder } from "@/components/module-placeholder";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireTeamUser();
  const canManageSettings = roleHasPermission(user.role, "settings.manage");
  const canManageUsers = roleHasPermission(user.role, "users.manage");

  if (!canManageSettings && !canManageUsers) {
    return (
      <>
        <PageHeader title="Settings" standards={["9.3"]} />
        <ModulePlaceholder note="You need admin or audit manager access to manage settings." />
      </>
    );
  }

  const [usersList, scales, schemes, tmpls, org, ai] = await Promise.all([
    canManageUsers ? listUsers() : Promise.resolve([]),
    canManageSettings ? listRiskScales() : Promise.resolve([]),
    canManageSettings ? listRatingSchemes() : Promise.resolve([]),
    canManageSettings ? listTemplates() : Promise.resolve([]),
    canManageSettings ? getAppSettings() : Promise.resolve(null),
    canManageSettings ? getAiSettingsForUi() : Promise.resolve(null),
  ]);

  return (
    <>
      <PageHeader
        title="Settings"
        description="Users, methodology configuration (scales, ratings, templates), and organization branding."
        standards={["9.3"]}
      />
      <Tabs defaultValue={canManageUsers ? "users" : "scales"}>
        <TabsList>
          {canManageUsers && <TabsTrigger value="users">Users</TabsTrigger>}
          {canManageSettings && (
            <>
              <TabsTrigger value="scales">Risk Scales</TabsTrigger>
              <TabsTrigger value="ratings">Rating Schemes</TabsTrigger>
              <TabsTrigger value="templates">Templates</TabsTrigger>
              <TabsTrigger value="ai">AI</TabsTrigger>
              <TabsTrigger value="org">Organization</TabsTrigger>
            </>
          )}
        </TabsList>
        {canManageUsers && (
          <TabsContent value="users">
            <UsersTab users={usersList} currentUserId={user.id} />
          </TabsContent>
        )}
        {canManageSettings && (
          <>
            <TabsContent value="scales">
              <ScalesTab scales={scales} />
            </TabsContent>
            <TabsContent value="ratings">
              <RatingsTab schemes={schemes} />
            </TabsContent>
            <TabsContent value="templates">
              <TemplatesTab templates={tmpls} />
            </TabsContent>
            <TabsContent value="ai">
              <AiTab settings={ai} />
            </TabsContent>
            <TabsContent value="org">
              <OrgTab orgName={org?.orgName ?? "Internal Audit"} />
            </TabsContent>
          </>
        )}
      </Tabs>
    </>
  );
}
