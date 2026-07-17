"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import {
  addTeamRemediationUpdate,
  decideExtension,
  transitionIssue,
} from "@/modules/issues/actions";
import { ISSUE_STATUSES, type IssueStatus } from "@/modules/issues/schema";
import { IssueFormFields, type IssueFormOptions } from "./issue-form-dialog";

const NEXT_ACTIONS: Partial<Record<IssueStatus, { to: IssueStatus; label: string }[]>> = {
  draft: [{ to: "issued", label: "Issue to owner" }],
  issued: [{ to: "risk_accepted", label: "Accept risk" }],
  in_remediation: [{ to: "risk_accepted", label: "Accept risk" }],
  evidence_submitted: [
    { to: "closed_verified", label: "Verify & close" },
    { to: "reopened", label: "Reopen (evidence insufficient)" },
    { to: "risk_accepted", label: "Accept risk" },
  ],
  closed_verified: [{ to: "reopened", label: "Reopen" }],
  risk_accepted: [{ to: "reopened", label: "Reopen" }],
  reopened: [
    { to: "closed_verified", label: "Verify & close" },
    { to: "risk_accepted", label: "Accept risk" },
  ],
};

type Issue = Parameters<typeof IssueFormFields>[0]["issue"] & {
  id: string;
  status: IssueStatus;
  dueDate: string | null;
  history: {
    id: string;
    fromStatus: string | null;
    toStatus: string;
    note: string | null;
    createdAt: Date | string;
    actorName: string;
  }[];
  updates: {
    id: string;
    narrative: string;
    createdAt: Date | string;
    authorName: string;
    authorRole: string;
  }[];
  extensions: {
    id: string;
    previousDueDate: string | null;
    requestedDueDate: string;
    reason: string;
    status: "requested" | "approved" | "rejected";
  }[];
};

export function IssueDetail({
  issue,
  options,
}: {
  issue: Issue;
  options: IssueFormOptions;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function onTransition(to: IssueStatus) {
    setPending(true);
    const result = await transitionIssue({ id: issue.id, to });
    setPending(false);
    if (result?.serverError) toast.error(result.serverError);
    else {
      toast.success(`Status: ${to.replace(/_/g, " ")}`);
      router.refresh();
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="text-base">Finding</CardTitle>
            <Badge variant={issue.status === "closed_verified" ? "default" : "outline"}>
              {issue.status.replace(/_/g, " ")}
            </Badge>
          </CardHeader>
          <CardContent>
            <IssueFormFields issue={issue} options={options} />
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Lifecycle</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {(NEXT_ACTIONS[issue.status] ?? []).map((a) => (
              <Button
                key={a.to}
                variant={a.to === "closed_verified" ? "default" : "outline"}
                size="sm"
                className="w-full"
                disabled={pending}
                onClick={() => onTransition(a.to)}
              >
                {a.label}
              </Button>
            ))}
            {(NEXT_ACTIONS[issue.status] ?? []).length === 0 && (
              <p className="text-sm text-muted-foreground">
                Waiting on the owner via the portal.
              </p>
            )}
          </CardContent>
        </Card>

        {issue.extensions.some((e) => e.status === "requested") && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Extension requests</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {issue.extensions
                .filter((e) => e.status === "requested")
                .map((e) => (
                  <div key={e.id} className="rounded-md border p-2 text-sm">
                    <p>
                      {e.previousDueDate ?? "—"} → <strong>{e.requestedDueDate}</strong>
                    </p>
                    <p className="text-xs text-muted-foreground">{e.reason}</p>
                    <div className="mt-2 flex gap-2">
                      <Button
                        size="sm"
                        disabled={pending}
                        onClick={async () => {
                          const r = await decideExtension({ changeId: e.id, approve: true });
                          if (r?.serverError) toast.error(r.serverError);
                          else router.refresh();
                        }}
                      >
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={pending}
                        onClick={async () => {
                          const r = await decideExtension({ changeId: e.id, approve: false });
                          if (r?.serverError) toast.error(r.serverError);
                          else router.refresh();
                        }}
                      >
                        Reject
                      </Button>
                    </div>
                  </div>
                ))}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Remediation thread</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <form
              className="space-y-2"
              onSubmit={async (e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const narrative = String(new FormData(form).get("narrative") || "");
                if (!narrative) return;
                setPending(true);
                const r = await addTeamRemediationUpdate({ issueId: issue.id, narrative });
                setPending(false);
                if (r?.serverError) toast.error(r.serverError);
                else {
                  form.reset();
                  router.refresh();
                }
              }}
            >
              <Textarea name="narrative" rows={2} placeholder="Add an update…" />
              <Button type="submit" variant="outline" size="sm" disabled={pending}>
                Post
              </Button>
            </form>
            <ul className="space-y-2">
              {issue.updates.map((u) => (
                <li key={u.id} className="rounded-md border p-2 text-sm">
                  <p className="text-xs text-muted-foreground">
                    {u.authorName} ({u.authorRole === "auditee" ? "owner" : "audit team"}) ·{" "}
                    {new Date(u.createdAt).toLocaleString()}
                  </p>
                  <p>{u.narrative}</p>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Status history</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {issue.history.map((h) => (
                <li key={h.id} className="flex flex-col">
                  <span>
                    {h.fromStatus ? `${h.fromStatus.replace(/_/g, " ")} → ` : ""}
                    <strong>{h.toStatus.replace(/_/g, " ")}</strong>
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {h.actorName} · {new Date(h.createdAt).toLocaleString()}
                    {h.note && ` — ${h.note}`}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
