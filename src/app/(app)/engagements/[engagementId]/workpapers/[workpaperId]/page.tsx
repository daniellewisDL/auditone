import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { getWorkpaper } from "@/modules/engagements/queries";
import { getSession } from "@/server/auth/session";
import { WorkpaperDetail } from "@/modules/engagements/components/workpaper-detail";

export const metadata = { title: "Workpaper" };

export default async function WorkpaperPage({
  params,
}: {
  params: Promise<{ engagementId: string; workpaperId: string }>;
}) {
  const { engagementId, workpaperId } = await params;
  const [wp, session] = await Promise.all([getWorkpaper(workpaperId), getSession()]);
  if (!wp || wp.engagementId !== engagementId) notFound();

  return (
    <>
      <div>
        <Button
          variant="ghost"
          size="sm"
          render={<Link href={`/engagements/${engagementId}`} />}
        >
          <ArrowLeft className="size-4" /> Engagement
        </Button>
      </div>
      <PageHeader
        title={`${wp.refNo} — ${wp.title}`}
        description={
          wp.preparerName
            ? `Prepared by ${wp.preparerName}${wp.reviewerName ? ` · reviewed by ${wp.reviewerName}` : ""}`
            : undefined
        }
        standards={["14.6", "12.3"]}
      />
      <WorkpaperDetail
        workpaper={{
          id: wp.id,
          status: wp.status,
          text: ((wp.content as { text?: string })?.text ?? ""),
          preparerId: wp.preparerId,
        }}
        notes={wp.notes}
        evidence={wp.evidence.map((e) => ({
          id: e.id,
          filename: e.filename,
          sizeBytes: e.sizeBytes,
        }))}
        currentUserId={session!.user.id}
      />
    </>
  );
}
