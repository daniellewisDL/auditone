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
import { createEngagement } from "@/modules/engagements/actions";

type Options = {
  entities: { id: string; name: string }[];
  teamUsers: { id: string; name: string }[];
  planItems: { id: string; title: string; entityId: string | null }[];
};

export function NewEngagementDialog({ options }: { options: Options }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [planItemId, setPlanItemId] = useState("");

  const selectedPlanItem = options.planItems.find((p) => p.id === planItemId);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setPending(true);
    const result = await createEngagement({
      planItemId: planItemId || null,
      entityId: String(form.get("entityId")),
      title: String(form.get("title")),
      leadId: String(form.get("leadId") || "") || null,
      objective: String(form.get("objective") || "") || undefined,
      startDate: String(form.get("startDate") || "") || undefined,
      endDate: String(form.get("endDate") || "") || undefined,
    });
    setPending(false);
    if (result?.serverError || result?.validationErrors) {
      toast.error(result.serverError ?? "Check the form");
      return;
    }
    toast.success("Engagement created");
    setOpen(false);
    if (result?.data?.id) router.push(`/engagements/${result.data.id}`);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>New engagement</DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New engagement</DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="eng-plan-item">From plan item (optional)</Label>
            <NativeSelect
              id="eng-plan-item"
              value={planItemId}
              onChange={(e) => setPlanItemId(e.target.value)}
            >
              <NativeSelectOption value="">— standalone —</NativeSelectOption>
              {options.planItems.map((p) => (
                <NativeSelectOption key={p.id} value={p.id}>
                  {p.title}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
          <div className="space-y-2">
            <Label htmlFor="eng-title">Title</Label>
            <Input
              id="eng-title"
              name="title"
              required
              key={planItemId}
              defaultValue={selectedPlanItem?.title ?? ""}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="eng-entity">Entity</Label>
              <NativeSelect
                id="eng-entity"
                name="entityId"
                required
                key={`e-${planItemId}`}
                defaultValue={selectedPlanItem?.entityId ?? ""}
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
              <Label htmlFor="eng-lead">Lead auditor</Label>
              <NativeSelect id="eng-lead" name="leadId">
                <NativeSelectOption value="">—</NativeSelectOption>
                {options.teamUsers.map((u) => (
                  <NativeSelectOption key={u.id} value={u.id}>
                    {u.name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="eng-start">Start</Label>
              <Input id="eng-start" name="startDate" type="date" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="eng-end">End</Label>
              <Input id="eng-end" name="endDate" type="date" />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="eng-objective">Objective</Label>
            <Textarea id="eng-objective" name="objective" rows={2} />
          </div>
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Creating…" : "Create engagement"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
