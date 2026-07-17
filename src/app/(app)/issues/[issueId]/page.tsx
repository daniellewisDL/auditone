import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { getIssue, getIssueFormOptions } from "@/modules/issues/queries";
import { IssueDetail } from "@/modules/issues/components/issue-detail";

export const metadata = { title: "Issue" };

export default async function IssuePage({
  params,
}: {
  params: Promise<{ issueId: string }>;
}) {
  const { issueId } = await params;
  const [issue, options] = await Promise.all([getIssue(issueId), getIssueFormOptions()]);
  if (!issue || issue.archivedAt) notFound();

  return (
    <>
      <div>
        <Button variant="ghost" size="sm" render={<Link href="/issues" />}>
          <ArrowLeft className="size-4" /> Issues
        </Button>
      </div>
      <PageHeader title={issue.title} standards={["14.3", "14.4", "15.2", "11.5"]} />
      <IssueDetail issue={issue} options={options} />
    </>
  );
}
