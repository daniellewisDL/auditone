"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  addPortalRemediationUpdate,
  requestDueDateExtension,
} from "@/modules/issues/portal-actions";

export function PortalIssueActions({
  issueId,
  closed,
  currentDueDate,
  hasPendingExtension,
}: {
  issueId: string;
  closed: boolean;
  currentDueDate: string | null;
  hasPendingExtension: boolean;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [markSubmitted, setMarkSubmitted] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  if (closed) return null;

  async function onRespond(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const narrative = String(new FormData(form).get("narrative") || "");
    if (!narrative) return;
    setPending(true);
    const result = await addPortalRemediationUpdate({
      issueId,
      narrative,
      markEvidenceSubmitted: markSubmitted,
    });
    if (result?.serverError || !result?.data) {
      setPending(false);
      toast.error(result?.serverError ?? "Could not post the update");
      return;
    }

    // Attach evidence file (if selected) to the update we just created.
    const file = fileRef.current?.files?.[0];
    if (file) {
      const data = new FormData();
      data.set("file", file);
      data.set("subjectType", "remediation_update");
      data.set("subjectId", result.data.updateId);
      const res = await fetch("/api/uploads", { method: "POST", body: data });
      if (!res.ok) toast.error("Update posted, but the file upload failed");
    }
    setPending(false);
    toast.success("Update submitted to the audit team");
    form.reset();
    setMarkSubmitted(false);
    router.refresh();
  }

  async function onExtension(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setPending(true);
    const result = await requestDueDateExtension({
      issueId,
      requestedDueDate: String(data.get("requestedDueDate")),
      reason: String(data.get("reason")),
    });
    setPending(false);
    if (result?.serverError || result?.validationErrors) {
      toast.error(result.serverError ?? "Check the form");
      return;
    }
    toast.success("Extension requested");
    form.reset();
    router.refresh();
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Respond</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onRespond} className="space-y-3">
            <Textarea
              name="narrative"
              rows={4}
              required
              placeholder="Describe the remediation progress or actions taken…"
            />
            <div className="space-y-2">
              <Label htmlFor="evidence-file">Attach evidence (optional)</Label>
              <input
                id="evidence-file"
                ref={fileRef}
                type="file"
                className="block w-full text-sm text-muted-foreground file:mr-3 file:rounded-md file:border file:bg-transparent file:px-3 file:py-1.5 file:text-sm file:font-medium"
              />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={markSubmitted}
                onCheckedChange={(v) => setMarkSubmitted(v === true)}
              />
              Remediation is complete — submit for audit verification
            </label>
            <Button type="submit" disabled={pending}>
              {pending ? "Submitting…" : "Submit update"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Request due-date extension</CardTitle>
        </CardHeader>
        <CardContent>
          {hasPendingExtension ? (
            <p className="text-sm text-muted-foreground">
              An extension request is pending with the audit team.
            </p>
          ) : (
            <form onSubmit={onExtension} className="space-y-3">
              <div className="space-y-2">
                <Label htmlFor="ext-date">New due date</Label>
                <Input
                  id="ext-date"
                  name="requestedDueDate"
                  type="date"
                  required
                  min={currentDueDate ?? undefined}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ext-reason">Reason</Label>
                <Textarea id="ext-reason" name="reason" rows={2} required />
              </div>
              <Button type="submit" variant="outline" disabled={pending}>
                {pending ? "Sending…" : "Request extension"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
