"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { saveAllocation } from "@/modules/plan/actions";

type TeamUser = { id: string; name: string; availableHoursPerYear: number };
type Allocation = {
  id: string;
  planItemId: string;
  userId: string;
  hours: string;
  itemTitle: string;
};

export function CapacityTab({
  items,
  teamUsers,
  allocations,
}: {
  items: { id: string; title: string }[];
  teamUsers: TeamUser[];
  allocations: Allocation[];
}) {
  const [pending, setPending] = useState(false);

  const allocatedByUser = new Map<string, number>();
  for (const a of allocations) {
    allocatedByUser.set(
      a.userId,
      (allocatedByUser.get(a.userId) ?? 0) + parseFloat(a.hours),
    );
  }

  async function onAllocate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setPending(true);
    const result = await saveAllocation({
      planItemId: String(form.get("planItemId")),
      userId: String(form.get("userId")),
      hours: Number(form.get("hours")),
    });
    setPending(false);
    if (result?.serverError || result?.validationErrors) {
      toast.error(result.serverError ?? "Check the form");
      return;
    }
    toast.success("Allocation saved");
    (e.target as HTMLFormElement).reset();
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Allocate hours</CardTitle>
        </CardHeader>
        <CardContent>
          {items.length === 0 ? (
            <p className="text-sm text-muted-foreground">Add plan items first.</p>
          ) : (
            <form onSubmit={onAllocate} className="flex flex-wrap items-end gap-3">
              <div className="min-w-56 space-y-2">
                <Label htmlFor="alloc-item">Plan item</Label>
                <NativeSelect id="alloc-item" name="planItemId" required>
                  {items.map((i) => (
                    <NativeSelectOption key={i.id} value={i.id}>
                      {i.title}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </div>
              <div className="min-w-44 space-y-2">
                <Label htmlFor="alloc-user">Auditor</Label>
                <NativeSelect id="alloc-user" name="userId" required>
                  {teamUsers.map((u) => (
                    <NativeSelectOption key={u.id} value={u.id}>
                      {u.name}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </div>
              <div className="space-y-2">
                <Label htmlFor="alloc-hours">Hours</Label>
                <Input
                  id="alloc-hours"
                  name="hours"
                  type="number"
                  min={0}
                  required
                  className="w-24"
                />
              </div>
              <Button type="submit" disabled={pending}>
                {pending ? "Saving…" : "Allocate"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Team capacity (IIA Std 10.2)</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Auditor</TableHead>
                <TableHead className="text-right">Allocated</TableHead>
                <TableHead className="text-right">Available</TableHead>
                <TableHead className="w-56">Utilization</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {teamUsers.map((u) => {
                const allocated = allocatedByUser.get(u.id) ?? 0;
                const pct =
                  u.availableHoursPerYear > 0
                    ? Math.round((allocated / u.availableHoursPerYear) * 100)
                    : 0;
                return (
                  <TableRow key={u.id}>
                    <TableCell className="font-medium">{u.name}</TableCell>
                    <TableCell className="text-right">{allocated}</TableCell>
                    <TableCell className="text-right">{u.availableHoursPerYear}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Progress value={Math.min(pct, 100)} className="h-2" />
                        <span
                          className={`w-12 text-right text-xs ${
                            pct > 100 ? "font-semibold text-red-600" : "text-muted-foreground"
                          }`}
                        >
                          {pct}%
                        </span>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          {allocations.length > 0 && (
            <p className="mt-3 text-xs text-muted-foreground">
              {allocations.length} allocations across {items.length} plan items.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
