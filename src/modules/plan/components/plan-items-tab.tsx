"use client";

import { Trash2 } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import {
  approvePlan,
  removePlanItem,
  savePlanItem,
  setPlanItemStatus,
} from "@/modules/plan/actions";

type Item = {
  id: string;
  title: string;
  type: "assurance" | "advisory" | "follow_up" | "other";
  quarter: number | null;
  estimatedHours: number;
  status: string;
  rationale: string | null;
  entityId: string | null;
  entityName: string | null;
  driverScore: string | null;
};

type EntityOption = {
  id: string;
  name: string;
  compositeScore: string | null;
  period: string | null;
};

const ITEM_STATUSES = [
  "proposed",
  "approved",
  "in_progress",
  "complete",
  "deferred",
  "cancelled",
] as const;

export function PlanItemsTab({
  plan,
  items,
  entityOptions,
}: {
  plan: { id: string; status: string };
  items: Item[];
  entityOptions: EntityOption[];
}) {
  const [itemOpen, setItemOpen] = useState(false);
  const [editing, setEditing] = useState<Item | null>(null);
  const [approveOpen, setApproveOpen] = useState(false);
  const [pending, setPending] = useState(false);

  const totalHours = items
    .filter((i) => !["deferred", "cancelled"].includes(i.status))
    .reduce((sum, i) => sum + i.estimatedHours, 0);

  async function onSaveItem(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setPending(true);
    const result = await savePlanItem({
      id: editing?.id,
      planId: plan.id,
      entityId: String(form.get("entityId") || "") || null,
      title: String(form.get("title")),
      type: String(form.get("type")) as Item["type"],
      quarter: form.get("quarter") ? Number(form.get("quarter")) : null,
      estimatedHours: Number(form.get("hours") || 0),
      rationale: String(form.get("rationale") || "") || undefined,
    });
    setPending(false);
    if (result?.serverError || result?.validationErrors) {
      toast.error(result.serverError ?? "Check the form");
      return;
    }
    toast.success("Plan item saved");
    setItemOpen(false);
  }

  async function onApprove(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setPending(true);
    const result = await approvePlan({
      planId: plan.id,
      reason: String(form.get("reason")),
    });
    setPending(false);
    if (result?.serverError || result?.validationErrors) {
      toast.error(result.serverError ?? "Could not approve");
      return;
    }
    toast.success("Plan approved — version snapshot created");
    setApproveOpen(false);
  }

  return (
    <Card>
      <CardContent className="space-y-4 pt-6">
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {items.length} items · {totalHours.toLocaleString()} planned hours
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setEditing(null);
                setItemOpen(true);
              }}
            >
              Add item
            </Button>
            <Button onClick={() => setApproveOpen(true)} disabled={items.length === 0}>
              {plan.status === "approved" ? "Approve amendment" : "Approve plan"}
            </Button>
          </div>
        </div>

        {items.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Build the plan from risk-assessed entities — the highest composite
            scores first.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Entity</TableHead>
                <TableHead>Risk</TableHead>
                <TableHead>Qtr</TableHead>
                <TableHead className="text-right">Hours</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-24" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">
                    {item.title}
                    <span className="ml-2 text-xs capitalize text-muted-foreground">
                      {item.type.replace("_", " ")}
                    </span>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {item.entityName ?? "—"}
                  </TableCell>
                  <TableCell>
                    {item.driverScore ? (
                      <Badge variant="outline">{parseFloat(item.driverScore).toFixed(1)}</Badge>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell>{item.quarter ? `Q${item.quarter}` : "—"}</TableCell>
                  <TableCell className="text-right">{item.estimatedHours}</TableCell>
                  <TableCell>
                    <NativeSelect
                      value={item.status}
                      className="w-32"
                      onChange={async (e) => {
                        const r = await setPlanItemStatus({
                          id: item.id,
                          status: e.target.value as (typeof ITEM_STATUSES)[number],
                        });
                        if (r?.serverError) toast.error(r.serverError);
                      }}
                    >
                      {ITEM_STATUSES.map((s) => (
                        <NativeSelectOption key={s} value={s}>
                          {s.replace("_", " ")}
                        </NativeSelectOption>
                      ))}
                    </NativeSelect>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditing(item);
                          setItemOpen(true);
                        }}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={async () => {
                          const r = await removePlanItem({ id: item.id });
                          if (r?.serverError) toast.error(r.serverError);
                        }}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        <Dialog open={itemOpen} onOpenChange={setItemOpen}>
          <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>{editing ? "Edit plan item" : "Add plan item"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={onSaveItem} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="item-title">Title</Label>
                <Input id="item-title" name="title" required defaultValue={editing?.title} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="item-entity">Entity (with latest final risk score)</Label>
                <NativeSelect
                  id="item-entity"
                  name="entityId"
                  defaultValue={editing?.entityId ?? ""}
                >
                  <NativeSelectOption value="">— none —</NativeSelectOption>
                  {entityOptions.map((e) => (
                    <NativeSelectOption key={e.id} value={e.id}>
                      {e.name}
                      {e.compositeScore
                        ? ` — ${parseFloat(e.compositeScore).toFixed(1)} (${e.period})`
                        : " — unscored"}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="item-type">Type</Label>
                  <NativeSelect id="item-type" name="type" defaultValue={editing?.type ?? "assurance"}>
                    <NativeSelectOption value="assurance">Assurance</NativeSelectOption>
                    <NativeSelectOption value="advisory">Advisory</NativeSelectOption>
                    <NativeSelectOption value="follow_up">Follow-up</NativeSelectOption>
                    <NativeSelectOption value="other">Other</NativeSelectOption>
                  </NativeSelect>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="item-quarter">Quarter</Label>
                  <NativeSelect
                    id="item-quarter"
                    name="quarter"
                    defaultValue={editing?.quarter?.toString() ?? ""}
                  >
                    <NativeSelectOption value="">—</NativeSelectOption>
                    {[1, 2, 3, 4].map((q) => (
                      <NativeSelectOption key={q} value={String(q)}>
                        Q{q}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="item-hours">Est. hours</Label>
                  <Input
                    id="item-hours"
                    name="hours"
                    type="number"
                    min={0}
                    defaultValue={editing?.estimatedHours ?? 0}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="item-rationale">Rationale</Label>
                <Textarea
                  id="item-rationale"
                  name="rationale"
                  rows={2}
                  defaultValue={editing?.rationale ?? ""}
                  placeholder="Why this is on the plan (risk drivers, requests, rotation…)"
                />
              </div>
              <Button type="submit" className="w-full" disabled={pending}>
                {pending ? "Saving…" : "Save item"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog open={approveOpen} onOpenChange={setApproveOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {plan.status === "approved" ? "Approve amendment" : "Approve plan"}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={onApprove} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="approve-reason">Reason</Label>
                <Textarea
                  id="approve-reason"
                  name="reason"
                  rows={2}
                  required
                  placeholder={
                    plan.status === "approved"
                      ? "Q3 amendment: emerging risk in supplier onboarding"
                      : "Initial annual plan approval"
                  }
                />
                <p className="text-xs text-muted-foreground">
                  Approval freezes a version snapshot of every item — the audit
                  trail of what changed and why.
                </p>
              </div>
              <Button type="submit" className="w-full" disabled={pending}>
                {pending ? "Approving…" : "Approve and snapshot"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
