"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { createWorkpaper } from "@/modules/engagements/actions";

type Workpaper = {
  id: string;
  refNo: string;
  title: string;
  status: "draft" | "in_review" | "approved";
  openNotes: number;
};

const STATUS_VARIANTS = {
  draft: "secondary",
  in_review: "outline",
  approved: "default",
} as const;

export function WorkpapersTab({
  engagementId,
  workpapers,
  steps,
}: {
  engagementId: string;
  workpapers: Workpaper[];
  steps: { id: string; description: string }[];
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  async function onCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setPending(true);
    const result = await createWorkpaper({
      engagementId,
      refNo: String(form.get("refNo")),
      title: String(form.get("title")),
      stepId: String(form.get("stepId") || "") || null,
    });
    setPending(false);
    if (result?.serverError || result?.validationErrors) {
      toast.error(result.serverError ?? "Check the form");
      return;
    }
    toast.success("Workpaper created");
    setOpen(false);
  }

  return (
    <Card>
      <CardContent className="space-y-4 pt-6">
        <div className="flex justify-end">
          <Button onClick={() => setOpen(true)}>New workpaper</Button>
        </div>
        {workpapers.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Workpapers document the work performed and evidence obtained (IIA
            Std 14.6), with preparer/reviewer sign-off.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-20">Ref</TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Open notes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {workpapers.map((wp) => (
                <TableRow key={wp.id}>
                  <TableCell className="font-mono text-sm">{wp.refNo}</TableCell>
                  <TableCell className="font-medium">
                    <Link
                      href={`/engagements/${engagementId}/workpapers/${wp.id}`}
                      className="hover:underline"
                    >
                      {wp.title}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <Badge variant={STATUS_VARIANTS[wp.status]}>
                      {wp.status.replace("_", " ")}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {wp.openNotes > 0 ? (
                      <Badge variant="destructive">{wp.openNotes}</Badge>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New workpaper</DialogTitle>
            </DialogHeader>
            <form onSubmit={onCreate} className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="wp-ref">Ref no.</Label>
                  <Input id="wp-ref" name="refNo" required placeholder="A-1" />
                </div>
                <div className="col-span-2 space-y-2">
                  <Label htmlFor="wp-title">Title</Label>
                  <Input id="wp-title" name="title" required />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="wp-step">Linked program step (optional)</Label>
                <NativeSelect id="wp-step" name="stepId">
                  <NativeSelectOption value="">—</NativeSelectOption>
                  {steps.map((s) => (
                    <NativeSelectOption key={s.id} value={s.id}>
                      {s.description.slice(0, 80)}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </div>
              <Button type="submit" className="w-full" disabled={pending}>
                {pending ? "Creating…" : "Create workpaper"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
