import { requirePortalUser } from "@/server/auth/authorize";
import { ModulePlaceholder } from "@/components/module-placeholder";

export const metadata = { title: "My Actions" };

export default async function PortalHomePage() {
  const user = await requirePortalUser();

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Welcome, {user.name}
        </h1>
        <p className="text-sm text-muted-foreground">
          Your open audit issues, remediation actions, and issued reports appear
          here.
        </p>
      </div>
      <ModulePlaceholder note="Issue responses, remediation evidence uploads, and report access land in Phase 5." />
    </div>
  );
}
