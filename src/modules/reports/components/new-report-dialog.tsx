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
import { createReport } from "@/modules/reports/actions";

export function NewReportDialog({
  engagements,
}: {
  engagements: { id: string; title: string }[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setPending(true);
    const result = await createReport({
      engagementId: String(form.get("engagementId")),
      title: String(form.get("title")),
    });
    setPending(false);
    if (result?.serverError || result?.validationErrors) {
      toast.error(result.serverError ?? "Check the form");
      return;
    }
    setOpen(false);
    if (result?.data?.id) router.push(`/reports/${result.data.id}`);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>New report</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New report</DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="rep-engagement">Engagement</Label>
            <NativeSelect id="rep-engagement" name="engagementId" required>
              {engagements.map((e) => (
                <NativeSelectOption key={e.id} value={e.id}>
                  {e.title}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
          <div className="space-y-2">
            <Label htmlFor="rep-title">Title</Label>
            <Input
              id="rep-title"
              name="title"
              required
              placeholder="Internal Audit Report — Procure-to-Pay"
            />
          </div>
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Creating…" : "Create report"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
