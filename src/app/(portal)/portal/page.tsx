import Link from "next/link";
import { requirePortalUser } from "@/server/auth/authorize";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { listMyIssues } from "@/modules/issues/portal-queries";

export const metadata = { title: "My Actions" };

function isOverdue(i: { dueDate: string | null; status: string }) {
  return (
    !!i.dueDate &&
    !["closed_verified", "risk_accepted"].includes(i.status) &&
    i.dueDate < new Date().toISOString().slice(0, 10)
  );
}

export default async function PortalHomePage() {
  const user = await requirePortalUser();
  const myIssues = await listMyIssues();
  const open = myIssues.filter(
    (i) => !["closed_verified", "risk_accepted"].includes(i.status),
  );

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Welcome, {user.name}</h1>
        <p className="text-sm text-muted-foreground">
          {open.length === 0
            ? "You have no open audit actions. Nice work."
            : `You have ${open.length} open audit action${open.length === 1 ? "" : "s"}.`}
        </p>
      </div>

      <div className="space-y-3">
        {myIssues.map((issue) => (
          <Card key={issue.id}>
            <CardContent className="flex flex-wrap items-center gap-3 py-4">
              <div className="min-w-0 flex-1">
                <Link
                  href={`/portal/issues/${issue.id}`}
                  className="font-medium hover:underline"
                >
                  {issue.title}
                </Link>
                <p className="text-xs text-muted-foreground">{issue.entityName}</p>
              </div>
              {issue.severityLabel && (
                <Badge
                  variant="outline"
                  style={{
                    borderColor: issue.severityColor!,
                    color: issue.severityColor!,
                  }}
                >
                  {issue.severityLabel}
                </Badge>
              )}
              {issue.dueDate && (
                <span
                  className={`text-sm ${isOverdue(issue) ? "font-semibold text-red-600" : "text-muted-foreground"}`}
                >
                  due {issue.dueDate}
                </span>
              )}
              <Badge variant={issue.status === "closed_verified" ? "default" : "secondary"}>
                {issue.status.replace(/_/g, " ")}
              </Badge>
            </CardContent>
          </Card>
        ))}
        {myIssues.length === 0 && (
          <Card>
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              No audit issues are assigned to you.
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
