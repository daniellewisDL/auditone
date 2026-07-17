import { PageHeader } from "@/components/page-header";
import { ModulePlaceholder } from "@/components/module-placeholder";

export const metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <>
      <PageHeader
        title="Settings"
        description="Users and roles, risk scales, rating schemes, templates, branding, and AI provider configuration."
        standards={["9.3"]}
      />
      <ModulePlaceholder note="User management, methodology configuration, and the BYO-key AI provider setup land in Phase 1." />
    </>
  );
}
