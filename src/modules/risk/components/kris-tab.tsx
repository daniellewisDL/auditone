"use client";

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
import { addKriValue, saveKri } from "@/modules/risk/actions";

type Kri = {
  id: string;
  entityId: string;
  entityName: string;
  name: string;
  unit: string | null;
  targetValue: string | null;
  warnThreshold: string | null;
  alertThreshold: string | null;
  latest: { value: string; asOfDate: string } | null;
};

export function KrisTab({
  kris,
  entities,
}: {
  kris: Kri[];
  entities?: { id: string; name: string }[];
}) {
  const entityOptions =
    entities ??
    Array.from(new Map(kris.map((k) => [k.entityId, k.entityName])).entries()).map(
      ([id, name]) => ({ id, name }),
    );
  const [createOpen, setCreateOpen] = useState(false);
  const [valueFor, setValueFor] = useState<Kri | null>(null);
  const [pending, setPending] = useState(false);

  function kriStatus(k: Kri): { label: string; color: string } | null {
    if (!k.latest) return null;
    const v = parseFloat(k.latest.value);
    if (k.alertThreshold != null && v >= parseFloat(k.alertThreshold))
      return { label: "alert", color: "#ef4444" };
    if (k.warnThreshold != null && v >= parseFloat(k.warnThreshold))
      return { label: "warn", color: "#f97316" };
    return { label: "ok", color: "#22c55e" };
  }

  async function onCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const num = (name: string) => {
      const raw = String(form.get(name) || "").trim();
      return raw === "" ? undefined : Number(raw);
    };
    setPending(true);
    const result = await saveKri({
      entityId: String(form.get("entityId")),
      name: String(form.get("name")),
      unit: String(form.get("unit") || "") || undefined,
      targetValue: num("target"),
      warnThreshold: num("warn"),
      alertThreshold: num("alert"),
    });
    setPending(false);
    if (result?.serverError || result?.validationErrors) {
      toast.error(result.serverError ?? "Check the form");
      return;
    }
    toast.success("KRI created");
    setCreateOpen(false);
  }

  async function onAddValue(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!valueFor) return;
    const form = new FormData(e.currentTarget);
    setPending(true);
    const result = await addKriValue({
      kriId: valueFor.id,
      value: Number(form.get("value")),
      asOfDate: String(form.get("asOfDate")),
      note: String(form.get("note") || "") || undefined,
    });
    setPending(false);
    if (result?.serverError || result?.validationErrors) {
      toast.error(result.serverError ?? "Check the form");
      return;
    }
    toast.success("Value recorded");
    setValueFor(null);
  }

  return (
    <Card>
      <CardContent className="space-y-4 pt-6">
        <div className="flex justify-end">
          <Button onClick={() => setCreateOpen(true)} disabled={entityOptions.length === 0}>
            New KRI
          </Button>
        </div>
        {entityOptions.length === 0 && (
          <p className="py-4 text-center text-sm text-muted-foreground">
            Add entities to the audit universe first.
          </p>
        )}
        {kris.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No key risk indicators yet. KRIs track risk between assessment
            cycles — e.g. overdue reconciliations, employee turnover, error rates.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Entity</TableHead>
                <TableHead>KRI</TableHead>
                <TableHead className="text-right">Latest</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-32" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {kris.map((k) => {
                const status = kriStatus(k);
                return (
                  <TableRow key={k.id}>
                    <TableCell className="text-muted-foreground">{k.entityName}</TableCell>
                    <TableCell className="font-medium">{k.name}</TableCell>
                    <TableCell className="text-right">
                      {k.latest
                        ? `${parseFloat(k.latest.value)}${k.unit ? ` ${k.unit}` : ""}`
                        : "—"}
                      {k.latest && (
                        <span className="ml-1 text-xs text-muted-foreground">
                          ({k.latest.asOfDate})
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      {status && (
                        <Badge
                          variant="outline"
                          style={{ borderColor: status.color, color: status.color }}
                        >
                          {status.label}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" onClick={() => setValueFor(k)}>
                        Add value
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}

        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New key risk indicator</DialogTitle>
            </DialogHeader>
            <form onSubmit={onCreate} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="kri-entity">Entity</Label>
                <NativeSelect id="kri-entity" name="entityId" required>
                  {entityOptions.map((e) => (
                    <NativeSelectOption key={e.id} value={e.id}>
                      {e.name}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="kri-name">Name</Label>
                  <Input id="kri-name" name="name" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="kri-unit">Unit</Label>
                  <Input id="kri-unit" name="unit" placeholder="%, count, $k…" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="kri-target">Target</Label>
                  <Input id="kri-target" name="target" type="number" step="any" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="kri-warn">Warn ≥</Label>
                  <Input id="kri-warn" name="warn" type="number" step="any" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="kri-alert">Alert ≥</Label>
                  <Input id="kri-alert" name="alert" type="number" step="any" />
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={pending}>
                {pending ? "Saving…" : "Create KRI"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog open={!!valueFor} onOpenChange={(o) => !o && setValueFor(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Record value — {valueFor?.name}</DialogTitle>
            </DialogHeader>
            <form onSubmit={onAddValue} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="kriv-value">Value</Label>
                  <Input id="kriv-value" name="value" type="number" step="any" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="kriv-date">As of</Label>
                  <Input
                    id="kriv-date"
                    name="asOfDate"
                    type="date"
                    required
                    defaultValue={new Date().toISOString().slice(0, 10)}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="kriv-note">Note</Label>
                <Input id="kriv-note" name="note" />
              </div>
              <Button type="submit" className="w-full" disabled={pending}>
                {pending ? "Saving…" : "Record value"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
