import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  getIssueAging,
  getIssueFormOptions,
  isOverdue,
  listIssues,
} from "@/modules/issues/queries";
import { IssueFormDialog } from "@/modules/issues/components/issue-form-dialog";

export const metadata = { title: "Issues" };

export default async function IssuesPage() {
  const [rows, aging, options] = await Promise.all([
    listIssues(),
    getIssueAging(),
    getIssueFormOptions(),
  ]);

  return (
    <>
      <PageHeader
        title="Issues & Exceptions"
        description="Findings with condition / criteria / cause / effect, remediation tracking, and verification."
        standards={["14.3", "14.4", "15.2"]}
        actions={<IssueFormDialog options={options} issue={null} />}
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-6">
            <p className="text-3xl font-semibold">{rows.length}</p>
            <p className="text-sm text-muted-foreground">Total issues</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-3xl font-semibold">{aging.openCount}</p>
            <p className="text-sm text-muted-foreground">Open (issued or later)</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p
              className={`text-3xl font-semibold ${aging.overdueCount > 0 ? "text-red-600" : ""}`}
            >
              {aging.overdueCount}
            </p>
            <p className="text-sm text-muted-foreground">Overdue</p>
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardContent className="pt-6">
          {rows.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No issues yet. Raise findings from engagements or ad-hoc.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Issue</TableHead>
                  <TableHead>Entity</TableHead>
                  <TableHead>Severity</TableHead>
                  <TableHead>Owner</TableHead>
                  <TableHead>Due</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">
                      <Link href={`/issues/${r.id}`} className="hover:underline">
                        {r.title}
                      </Link>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{r.entityName}</TableCell>
                    <TableCell>
                      {r.severityLabel ? (
                        <Badge
                          variant="outline"
                          style={{ borderColor: r.severityColor!, color: r.severityColor! }}
                        >
                          {r.severityLabel}
                        </Badge>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {r.ownerName ?? "—"}
                    </TableCell>
                    <TableCell>
                      <span className={isOverdue(r) ? "font-semibold text-red-600" : ""}>
                        {r.dueDate ?? "—"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          r.status === "closed_verified"
                            ? "default"
                            : r.status === "draft"
                              ? "secondary"
                              : "outline"
                        }
                      >
                        {r.status.replace(/_/g, " ")}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </>
  );
}
