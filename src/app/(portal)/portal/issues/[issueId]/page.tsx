import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getMyIssue } from "@/modules/issues/portal-queries";
import { PortalIssueActions } from "@/modules/issues/components/portal-issue-actions";

export const metadata = { title: "Issue" };

export default async function PortalIssuePage({
  params,
}: {
  params: Promise<{ issueId: string }>;
}) {
  const { issueId } = await params;
  const issue = await getMyIssue(issueId);
  if (!issue) notFound();

  const closed = ["closed_verified", "risk_accepted"].includes(issue.status);

  return (
    <div className="space-y-4">
      <div>
        <Button variant="ghost" size="sm" render={<Link href="/portal" />}>
          <ArrowLeft className="size-4" /> My actions
        </Button>
      </div>
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">{issue.title}</h1>
          {issue.severityLabel && (
            <Badge
              variant="outline"
              style={{ borderColor: issue.severityColor!, color: issue.severityColor! }}
            >
              {issue.severityLabel}
            </Badge>
          )}
          <Badge variant={closed ? "default" : "secondary"}>
            {issue.status.replace(/_/g, " ")}
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          {issue.entityName}
          {issue.dueDate && ` · due ${issue.dueDate}`}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">What we found</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          {issue.condition && <p>{issue.condition}</p>}
          {issue.recommendation && (
            <div>
              <p className="font-medium">Recommendation</p>
              <p className="text-muted-foreground">{issue.recommendation}</p>
            </div>
          )}
          {issue.managementResponse && (
            <div>
              <p className="font-medium">Management response</p>
              <p className="text-muted-foreground">{issue.managementResponse}</p>
            </div>
          )}
        </CardContent>
      </Card>

      <PortalIssueActions
        issueId={issue.id}
        closed={closed}
        currentDueDate={issue.dueDate}
        hasPendingExtension={issue.extensions.some((e) => e.status === "requested")}
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Updates</CardTitle>
        </CardHeader>
        <CardContent>
          {issue.updates.length === 0 ? (
            <p className="text-sm text-muted-foreground">No updates yet.</p>
          ) : (
            <ul className="space-y-2">
              {issue.updates.map((u) => (
                <li key={u.id} className="rounded-md border p-2 text-sm">
                  <p className="text-xs text-muted-foreground">
                    {u.authorName} ({u.authorRole === "auditee" ? "you" : "audit team"}) ·{" "}
                    {new Date(u.createdAt).toLocaleString()}
                  </p>
                  <p>{u.narrative}</p>
                  {u.evidence.length > 0 && (
                    <ul className="mt-1 space-y-1">
                      {u.evidence.map((f) => (
                        <li key={f.id}>
                          <a
                            href={`/api/files/${f.id}`}
                            className="text-xs underline underline-offset-2"
                          >
                            {f.filename}
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
