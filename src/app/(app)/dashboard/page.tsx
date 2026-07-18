import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getDashboard } from "@/modules/dashboard/queries";

export const metadata = { title: "Dashboard" };

const PHASE_LABELS: Record<string, string> = {
  planning: "Planning",
  fieldwork: "Fieldwork",
  reporting: "Reporting",
  wrapup: "Wrap-up",
};

export default async function DashboardPage() {
  const data = await getDashboard();
  const today = new Date().toISOString().slice(0, 10);
  const totalPlanItems = data.planProgress.reduce((s, p) => s + p.n, 0);
  const completePlanItems =
    data.planProgress.find((p) => p.status === "complete")?.n ?? 0;

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Cross-module view of risk, plan progress, engagement status, and issue aging."
        standards={["12.2"]}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <p className="text-3xl font-semibold">{data.activeEntities}</p>
            <p className="text-sm text-muted-foreground">
              <Link href="/universe" className="hover:underline">
                Auditable entities
              </Link>
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-3xl font-semibold">
              {data.engagementsByPhase.reduce((s, e) => s + e.n, 0)}
            </p>
            <p className="text-sm text-muted-foreground">
              <Link href="/engagements" className="hover:underline">
                Engagements
              </Link>{" "}
              {data.engagementsByPhase.length > 0 && (
                <span className="text-xs">
                  (
                  {data.engagementsByPhase
                    .map((e) => `${e.n} ${PHASE_LABELS[e.phase] ?? e.phase}`)
                    .join(" · ")}
                  )
                </span>
              )}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-3xl font-semibold">{data.openIssueCount}</p>
            <p className="text-sm text-muted-foreground">
              <Link href="/issues" className="hover:underline">
                Open issues
              </Link>
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p
              className={`text-3xl font-semibold ${data.overdueCount > 0 ? "text-red-600" : ""}`}
            >
              {data.overdueCount}
            </p>
            <p className="text-sm text-muted-foreground">Overdue issues</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              <Link href="/risk" className="hover:underline">
                Highest-risk entities
              </Link>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.topRisk.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Finalize risk assessments to populate this view.
              </p>
            ) : (
              <ul className="space-y-2">
                {data.topRisk.map((r) => (
                  <li key={r.entityId} className="flex items-center gap-3 text-sm">
                    <span className="flex-1">{r.entityName}</span>
                    <span className="text-xs text-muted-foreground">{r.period}</span>
                    <Badge variant="outline">
                      {parseFloat(r.compositeScore!).toFixed(1)}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              <Link href="/plan" className="hover:underline">
                {data.planYear} plan progress
              </Link>
              {data.planStatus && (
                <Badge variant="secondary" className="ml-2">
                  {data.planStatus}
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {totalPlanItems === 0 ? (
              <p className="text-sm text-muted-foreground">
                No {data.planYear} plan yet.
              </p>
            ) : (
              <div className="space-y-2 text-sm">
                <p>
                  {completePlanItems} of {totalPlanItems} plan items complete
                </p>
                <div className="flex flex-wrap gap-2">
                  {data.planProgress.map((p) => (
                    <Badge key={p.status} variant="outline">
                      {p.status.replace("_", " ")}: {p.n}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            <Link href="/issues" className="hover:underline">
              Issues due soonest
            </Link>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {data.dueSoon.length === 0 ? (
            <p className="text-sm text-muted-foreground">No open issues. 🎉</p>
          ) : (
            <ul className="space-y-2">
              {data.dueSoon.map((i) => (
                <li key={i.id} className="flex flex-wrap items-center gap-2 text-sm">
                  <Link href={`/issues/${i.id}`} className="flex-1 hover:underline">
                    {i.title}
                  </Link>
                  <span className="text-xs text-muted-foreground">{i.entityName}</span>
                  {i.severityLabel && (
                    <Badge
                      variant="outline"
                      style={{ borderColor: i.severityColor!, color: i.severityColor! }}
                    >
                      {i.severityLabel}
                    </Badge>
                  )}
                  {i.dueDate && (
                    <span
                      className={`text-xs ${i.dueDate < today ? "font-semibold text-red-600" : "text-muted-foreground"}`}
                    >
                      due {i.dueDate}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </>
  );
}
