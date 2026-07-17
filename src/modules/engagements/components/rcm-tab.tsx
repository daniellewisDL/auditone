"use client";

import { Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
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
import { deleteRcmRow, saveRcmRow } from "@/modules/engagements/actions";

type Row = {
  id: string;
  riskDescription: string;
  controlDescription: string | null;
  controlType: string | null;
  controlFrequency: string | null;
  assertion: string | null;
  testApproach: string | null;
};

export function RcmTab({ engagementId, rows }: { engagementId: string; rows: Row[] }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Row | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setPending(true);
    const result = await saveRcmRow({
      id: editing?.id,
      engagementId,
      riskDescription: String(form.get("risk")),
      controlDescription: String(form.get("control") || "") || undefined,
      controlType: String(form.get("controlType") || "") || undefined,
      controlFrequency: String(form.get("frequency") || "") || undefined,
      assertion: String(form.get("assertion") || "") || undefined,
      testApproach: String(form.get("testApproach") || "") || undefined,
    });
    setPending(false);
    if (result?.serverError || result?.validationErrors) {
      toast.error(result.serverError ?? "Check the form");
      return;
    }
    toast.success("RCM row saved");
    setOpen(false);
  }

  return (
    <Card>
      <CardContent className="space-y-4 pt-6">
        <div className="flex justify-end">
          <Button
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
          >
            Add row
          </Button>
        </div>
        {rows.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            The risk &amp; control matrix links engagement risks to controls and
            test approaches (IIA Std 13.2, 13.4).
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Risk</TableHead>
                <TableHead>Control</TableHead>
                <TableHead>Type / Freq</TableHead>
                <TableHead>Test approach</TableHead>
                <TableHead className="w-24" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="max-w-64 whitespace-normal">
                    {r.riskDescription}
                  </TableCell>
                  <TableCell className="max-w-64 whitespace-normal text-muted-foreground">
                    {r.controlDescription ?? "—"}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {[r.controlType, r.controlFrequency].filter(Boolean).join(" / ") || "—"}
                  </TableCell>
                  <TableCell className="max-w-64 whitespace-normal text-muted-foreground">
                    {r.testApproach ?? "—"}
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditing(r);
                          setOpen(true);
                        }}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={async () => {
                          const res = await deleteRcmRow({ id: r.id });
                          if (res?.serverError) toast.error(res.serverError);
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

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>{editing ? "Edit RCM row" : "Add RCM row"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={onSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="rcm-risk">Risk</Label>
                <Textarea
                  id="rcm-risk"
                  name="risk"
                  rows={2}
                  required
                  defaultValue={editing?.riskDescription}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="rcm-control">Control</Label>
                <Textarea
                  id="rcm-control"
                  name="control"
                  rows={2}
                  defaultValue={editing?.controlDescription ?? ""}
                />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="rcm-type">Control type</Label>
                  <NativeSelect
                    id="rcm-type"
                    name="controlType"
                    defaultValue={editing?.controlType ?? ""}
                  >
                    <NativeSelectOption value="">—</NativeSelectOption>
                    <NativeSelectOption value="preventive">Preventive</NativeSelectOption>
                    <NativeSelectOption value="detective">Detective</NativeSelectOption>
                    <NativeSelectOption value="corrective">Corrective</NativeSelectOption>
                  </NativeSelect>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="rcm-freq">Frequency</Label>
                  <NativeSelect
                    id="rcm-freq"
                    name="frequency"
                    defaultValue={editing?.controlFrequency ?? ""}
                  >
                    <NativeSelectOption value="">—</NativeSelectOption>
                    {["continuous", "daily", "weekly", "monthly", "quarterly", "annual"].map(
                      (f) => (
                        <NativeSelectOption key={f} value={f}>
                          {f}
                        </NativeSelectOption>
                      ),
                    )}
                  </NativeSelect>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="rcm-assertion">Assertion</Label>
                  <Input
                    id="rcm-assertion"
                    name="assertion"
                    defaultValue={editing?.assertion ?? ""}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="rcm-test">Test approach</Label>
                <Textarea
                  id="rcm-test"
                  name="testApproach"
                  rows={2}
                  defaultValue={editing?.testApproach ?? ""}
                />
              </div>
              <Button type="submit" className="w-full" disabled={pending}>
                {pending ? "Saving…" : "Save row"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
