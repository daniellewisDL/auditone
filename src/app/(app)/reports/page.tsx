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
import { listReportFormOptions, listReports } from "@/modules/reports/queries";
import { NewReportDialog } from "@/modules/reports/components/new-report-dialog";

export const metadata = { title: "Reports" };

export default async function ReportsPage() {
  const [rows, options] = await Promise.all([listReports(), listReportFormOptions()]);

  return (
    <>
      <PageHeader
        title="Reports"
        description="Block-based report builder pulling engagement data, with AI drafting, sign-off, and PDF / Word issuance."
        standards={["15.1", "11.3"]}
        actions={<NewReportDialog engagements={options.engagements} />}
      />
      <Card>
        <CardContent className="pt-6">
          {rows.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No reports yet. Create one from an engagement in the reporting
              phase.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Report</TableHead>
                  <TableHead>Engagement</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Version</TableHead>
                  <TableHead>Issued</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">
                      <Link href={`/reports/${r.id}`} className="hover:underline">
                        {r.title}
                      </Link>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {r.engagementTitle} · {r.entityName}
                    </TableCell>
                    <TableCell>
                      <Badge variant={r.status === "issued" ? "default" : "outline"}>
                        {r.status.replace("_", " ")}
                      </Badge>
                    </TableCell>
                    <TableCell>{r.currentVersionNo > 0 ? `v${r.currentVersionNo}` : "—"}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {r.issuedAt ? new Date(r.issuedAt).toLocaleDateString() : "—"}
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
