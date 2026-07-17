"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, RefreshCw, Sparkles, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import {
  addBlock,
  distributeReport,
  draftExecSummary,
  moveBlock,
  refreshAutoBlocks,
  removeBlock,
  transitionReport,
  updateBlockText,
} from "@/modules/reports/actions";

type Block = {
  id: string;
  type:
    | "heading"
    | "rich_text"
    | "exec_summary_ai"
    | "scope_auto"
    | "findings_table_auto"
    | "rating_summary_auto"
    | "finding_detail";
  content: unknown;
};

type Report = {
  id: string;
  status: "draft" | "in_review" | "approved" | "issued";
  blocks: Block[];
  aiEnabled: boolean;
  signoffs: { id: string; role: string; versionNo: number; userName: string; signedAt: Date | string }[];
  versions: { id: string; versionNo: number; note: string | null; createdAt: Date | string }[];
  distribution: { id: string; recipientName: string; recipientEmail: string }[];
};

const BLOCK_LABELS: Record<Block["type"], string> = {
  heading: "Heading",
  rich_text: "Text",
  exec_summary_ai: "Executive summary (AI-draftable)",
  scope_auto: "Scope (auto-pulled)",
  findings_table_auto: "Findings table (auto-pulled)",
  rating_summary_auto: "Rating summary (auto-pulled)",
  finding_detail: "Finding detail",
};

const NEXT_TRANSITIONS: Record<Report["status"], { to: "draft" | "in_review" | "approved" | "issued"; label: string }[]> = {
  draft: [{ to: "in_review", label: "Submit for review" }],
  in_review: [
    { to: "approved", label: "Approve (snapshots version)" },
    { to: "draft", label: "Return to draft" },
  ],
  approved: [
    { to: "issued", label: "Issue report" },
    { to: "draft", label: "Return to draft" },
  ],
  issued: [{ to: "draft", label: "Reopen for reissue (Std 11.4)" }],
};

function text(block: Block): string {
  return ((block.content as { text?: string })?.text ?? "");
}

export function ReportEditor({
  report,
  auditees,
}: {
  report: Report;
  auditees: { id: string; name: string; email: string }[];
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const locked = report.status === "issued";

  async function act(
    fn: () => Promise<{ serverError?: string } | null | undefined>,
    ok?: string,
  ) {
    setPending(true);
    const result = await fn();
    setPending(false);
    if (result?.serverError) toast.error(result.serverError);
    else {
      if (ok) toast.success(ok);
      router.refresh();
    }
  }

  function renderBlockBody(block: Block) {
    switch (block.type) {
      case "heading":
      case "rich_text":
      case "exec_summary_ai": {
        return (
          <form
            className="space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              const value = String(new FormData(e.currentTarget).get("text") || "");
              act(() => updateBlockText({ blockId: block.id, text: value }), "Saved");
            }}
          >
            <Textarea
              name="text"
              rows={block.type === "heading" ? 1 : 6}
              defaultValue={text(block)}
              disabled={locked}
              placeholder={
                block.type === "exec_summary_ai"
                  ? "Draft with AI or write the executive summary…"
                  : undefined
              }
            />
            {!locked && (
              <div className="flex gap-2">
                <Button type="submit" variant="outline" size="sm" disabled={pending}>
                  Save
                </Button>
                {block.type === "exec_summary_ai" &&
                  (report.aiEnabled ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      disabled={pending}
                      onClick={() =>
                        act(
                          () => draftExecSummary({ blockId: block.id }),
                          "Draft ready — review and edit before use",
                        )
                      }
                    >
                      <Sparkles className="size-4" /> Draft with AI
                    </Button>
                  ) : (
                    <span className="self-center text-xs text-muted-foreground">
                      Configure an AI provider in Settings → AI to enable drafting.
                    </span>
                  ))}
              </div>
            )}
          </form>
        );
      }
      case "scope_auto": {
        const c = block.content as { snapshot?: { scopeText?: string }; refreshedAt?: string } | null;
        return c?.snapshot ? (
          <div className="space-y-1">
            <p className="whitespace-pre-wrap text-sm">{c.snapshot.scopeText || "(scope doc is empty)"}</p>
            <p className="text-xs text-muted-foreground">
              Snapshot from {new Date(c.refreshedAt!).toLocaleString()} — use Refresh to re-pull.
            </p>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            Not pulled yet — click “Refresh from engagement”.
          </p>
        );
      }
      case "findings_table_auto": {
        const c = block.content as {
          snapshot?: { findings?: { id: string; title: string; severityLabel: string | null }[] };
          refreshedAt?: string;
        } | null;
        return c?.snapshot ? (
          <div className="space-y-1">
            <ul className="space-y-1 text-sm">
              {(c.snapshot.findings ?? []).map((f) => (
                <li key={f.id}>
                  <Badge variant="outline" className="mr-2">
                    {f.severityLabel ?? "unrated"}
                  </Badge>
                  {f.title}
                </li>
              ))}
              {(c.snapshot.findings ?? []).length === 0 && (
                <li className="text-muted-foreground">No findings on this engagement.</li>
              )}
            </ul>
            <p className="text-xs text-muted-foreground">
              Snapshot from {new Date(c.refreshedAt!).toLocaleString()}.
            </p>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            Not pulled yet — click “Refresh from engagement”.
          </p>
        );
      }
      default:
        return <p className="text-sm text-muted-foreground">Unsupported block.</p>;
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        {report.blocks.map((block, i) => (
          <Card key={block.id}>
            <CardHeader className="flex-row items-center justify-between py-3">
              <CardTitle className="text-sm text-muted-foreground">
                {BLOCK_LABELS[block.type]}
              </CardTitle>
              {!locked && (
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-7"
                    disabled={pending || i === 0}
                    onClick={() => act(() => moveBlock({ blockId: block.id, direction: "up" }))}
                  >
                    <ArrowUp className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-7"
                    disabled={pending || i === report.blocks.length - 1}
                    onClick={() =>
                      act(() => moveBlock({ blockId: block.id, direction: "down" }))
                    }
                  >
                    <ArrowDown className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-7"
                    disabled={pending}
                    onClick={() => act(() => removeBlock({ blockId: block.id }), "Block removed")}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              )}
            </CardHeader>
            <CardContent>{renderBlockBody(block)}</CardContent>
          </Card>
        ))}

        {!locked && (
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              disabled={pending}
              onClick={() => act(() => refreshAutoBlocks({ reportId: report.id }), "Auto blocks refreshed")}
            >
              <RefreshCw className="size-4" /> Refresh from engagement
            </Button>
            {(["heading", "rich_text", "exec_summary_ai", "scope_auto", "findings_table_auto"] as const).map(
              (type) => (
                <Button
                  key={type}
                  variant="ghost"
                  size="sm"
                  disabled={pending}
                  onClick={() => act(() => addBlock({ reportId: report.id, type }))}
                >
                  + {BLOCK_LABELS[type]}
                </Button>
              ),
            )}
          </div>
        )}
      </div>

      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Workflow</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {NEXT_TRANSITIONS[report.status].map((t) => (
              <Button
                key={t.to}
                className="w-full"
                variant={t.to === "issued" ? "default" : "outline"}
                size="sm"
                disabled={pending}
                onClick={() =>
                  act(() => transitionReport({ reportId: report.id, to: t.to }), `Report ${t.to.replace("_", " ")}`)
                }
              >
                {t.label}
              </Button>
            ))}
          </CardContent>
        </Card>

        {report.status === "issued" && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Distribution (portal access)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <form
                className="flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  const recipientUserId = String(
                    new FormData(e.currentTarget).get("recipient") || "",
                  );
                  if (!recipientUserId) return;
                  act(
                    () => distributeReport({ reportId: report.id, recipientUserId }),
                    "Recipient added",
                  );
                }}
              >
                <NativeSelect name="recipient" className="flex-1">
                  <NativeSelectOption value="">Add recipient…</NativeSelectOption>
                  {auditees.map((a) => (
                    <NativeSelectOption key={a.id} value={a.id}>
                      {a.name} ({a.email})
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
                <Button type="submit" variant="outline" size="sm" disabled={pending}>
                  Add
                </Button>
              </form>
              <ul className="space-y-1 text-sm text-muted-foreground">
                {report.distribution.map((d) => (
                  <li key={d.id}>
                    {d.recipientName} — {d.recipientEmail}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Versions & sign-offs</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {report.versions.length === 0 && (
              <p className="text-muted-foreground">
                Approval snapshots the block set as v1.
              </p>
            )}
            {report.versions.map((v) => (
              <div key={v.id}>
                <Badge variant="outline" className="mr-2">
                  v{v.versionNo}
                </Badge>
                {v.note} · {new Date(v.createdAt).toLocaleDateString()}
              </div>
            ))}
            {report.signoffs.map((s) => (
              <p key={s.id} className="text-xs text-muted-foreground">
                {s.role} sign-off by {s.userName} (v{s.versionNo}) ·{" "}
                {new Date(s.signedAt).toLocaleString()}
              </p>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
