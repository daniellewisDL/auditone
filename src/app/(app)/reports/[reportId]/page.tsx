import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FileDown } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getReport, listReportFormOptions } from "@/modules/reports/queries";
import { ReportEditor } from "@/modules/reports/components/report-editor";

export const metadata = { title: "Report" };

export default async function ReportPage({
  params,
}: {
  params: Promise<{ reportId: string }>;
}) {
  const { reportId } = await params;
  const [report, options] = await Promise.all([
    getReport(reportId),
    listReportFormOptions(),
  ]);
  if (!report) notFound();

  return (
    <>
      <div>
        <Button variant="ghost" size="sm" render={<Link href="/reports" />}>
          <ArrowLeft className="size-4" /> Reports
        </Button>
      </div>
      <PageHeader
        title={report.title}
        description={`${report.engagementTitle} · ${report.entityName}`}
        standards={["15.1", "11.3", "11.4"]}
        actions={
          <div className="flex items-center gap-2">
            <Badge variant={report.status === "issued" ? "default" : "outline"}>
              {report.status.replace("_", " ")}
              {report.currentVersionNo > 0 && ` · v${report.currentVersionNo}`}
            </Badge>
            <Button variant="outline" size="sm" render={<a href={`/api/exports/${report.id}?format=pdf`} />}>
              <FileDown className="size-4" /> PDF
            </Button>
            <Button variant="outline" size="sm" render={<a href={`/api/exports/${report.id}?format=docx`} />}>
              <FileDown className="size-4" /> Word
            </Button>
          </div>
        }
      />
      <ReportEditor report={report} auditees={options.auditees} />
    </>
  );
}
