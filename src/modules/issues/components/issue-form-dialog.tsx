"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { saveIssue } from "@/modules/issues/actions";

export type IssueFormOptions = {
  entities: { id: string; name: string }[];
  engagements: { id: string; title: string }[];
  severityLevels: { id: string; label: string; color: string }[];
  auditees: { id: string; name: string; email: string }[];
};

type IssueValues = {
  id?: string;
  engagementId?: string | null;
  entityId?: string;
  title?: string;
  condition?: string | null;
  criteria?: string | null;
  cause?: string | null;
  effect?: string | null;
  rootCauseCategory?: string | null;
  severityLevelId?: string | null;
  recommendation?: string | null;
  managementResponse?: string | null;
  ownerUserId?: string | null;
  dueDate?: string | null;
};

export function IssueFormFields({
  issue,
  options,
  onDone,
}: {
  issue: IssueValues | null;
  options: IssueFormOptions;
  onDone?: () => void;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const get = (k: string) => String(form.get(k) || "");
    setPending(true);
    const result = await saveIssue({
      id: issue?.id,
      engagementId: get("engagementId") || null,
      entityId: get("entityId"),
      title: get("title"),
      condition: get("condition") || undefined,
      criteria: get("criteria") || undefined,
      cause: get("cause") || undefined,
      effect: get("effect") || undefined,
      rootCauseCategory: get("rootCauseCategory") || undefined,
      severityLevelId: get("severityLevelId") || null,
      recommendation: get("recommendation") || undefined,
      managementResponse: get("managementResponse") || undefined,
      ownerUserId: get("ownerUserId") || null,
      dueDate: get("dueDate") || null,
    });
    setPending(false);
    if (result?.serverError || result?.validationErrors) {
      toast.error(result.serverError ?? "Check the form");
      return;
    }
    toast.success("Issue saved");
    onDone?.();
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="iss-title">Title</Label>
        <Input id="iss-title" name="title" required defaultValue={issue?.title} />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="iss-entity">Entity</Label>
          <NativeSelect
            id="iss-entity"
            name="entityId"
            required
            defaultValue={issue?.entityId ?? ""}
          >
            <NativeSelectOption value="">Select…</NativeSelectOption>
            {options.entities.map((e) => (
              <NativeSelectOption key={e.id} value={e.id}>
                {e.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
        <div className="space-y-2">
          <Label htmlFor="iss-engagement">Engagement</Label>
          <NativeSelect
            id="iss-engagement"
            name="engagementId"
            defaultValue={issue?.engagementId ?? ""}
          >
            <NativeSelectOption value="">— ad-hoc —</NativeSelectOption>
            {options.engagements.map((e) => (
              <NativeSelectOption key={e.id} value={e.id}>
                {e.title}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
      </div>
      {(["condition", "criteria", "cause", "effect"] as const).map((field) => (
        <div key={field} className="space-y-2">
          <Label htmlFor={`iss-${field}`} className="capitalize">
            {field}
          </Label>
          <Textarea
            id={`iss-${field}`}
            name={field}
            rows={2}
            defaultValue={issue?.[field] ?? ""}
          />
        </div>
      ))}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="iss-severity">Severity</Label>
          <NativeSelect
            id="iss-severity"
            name="severityLevelId"
            defaultValue={issue?.severityLevelId ?? ""}
          >
            <NativeSelectOption value="">—</NativeSelectOption>
            {options.severityLevels.map((l) => (
              <NativeSelectOption key={l.id} value={l.id}>
                {l.label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
        <div className="space-y-2">
          <Label htmlFor="iss-root">Root cause category</Label>
          <Input
            id="iss-root"
            name="rootCauseCategory"
            defaultValue={issue?.rootCauseCategory ?? ""}
            placeholder="People / Process / Technology…"
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="iss-rec">Recommendation</Label>
        <Textarea
          id="iss-rec"
          name="recommendation"
          rows={2}
          defaultValue={issue?.recommendation ?? ""}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="iss-mgmt">Management response</Label>
        <Textarea
          id="iss-mgmt"
          name="managementResponse"
          rows={2}
          defaultValue={issue?.managementResponse ?? ""}
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="iss-owner">Owner (auditee portal user)</Label>
          <NativeSelect
            id="iss-owner"
            name="ownerUserId"
            defaultValue={issue?.ownerUserId ?? ""}
          >
            <NativeSelectOption value="">— unassigned —</NativeSelectOption>
            {options.auditees.map((a) => (
              <NativeSelectOption key={a.id} value={a.id}>
                {a.name} ({a.email})
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
        <div className="space-y-2">
          <Label htmlFor="iss-due">Due date</Label>
          <Input id="iss-due" name="dueDate" type="date" defaultValue={issue?.dueDate ?? ""} />
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        No auditee accounts? Add one in Settings → Users with the “Auditee
        (portal)” role.
      </p>
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Saving…" : "Save issue"}
      </Button>
    </form>
  );
}

export function IssueFormDialog({
  issue,
  options,
}: {
  issue: IssueValues | null;
  options: IssueFormOptions;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>
        {issue ? "Edit issue" : "New issue"}
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{issue ? "Edit issue" : "New issue"}</DialogTitle>
        </DialogHeader>
        <IssueFormFields issue={issue} options={options} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
