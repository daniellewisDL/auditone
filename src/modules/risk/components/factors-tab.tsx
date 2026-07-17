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
import { archiveRiskFactor, saveRiskFactor } from "@/modules/risk/actions";

type Factor = {
  id: string;
  name: string;
  description: string | null;
  weight: string;
  scaleId: string;
  scaleName: string;
};

type Scale = { id: string; name: string };

export function FactorsTab({
  factors,
  scales,
}: {
  factors: Factor[];
  scales: Scale[];
}) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Factor | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setPending(true);
    const result = await saveRiskFactor({
      id: editing?.id,
      name: String(form.get("name")),
      description: String(form.get("description") || "") || undefined,
      weight: Number(form.get("weight")),
      scaleId: String(form.get("scaleId")),
    });
    setPending(false);
    if (result?.serverError || result?.validationErrors) {
      toast.error(result.serverError ?? "Check the form");
      return;
    }
    toast.success("Factor saved");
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
            disabled={scales.length === 0}
          >
            New factor
          </Button>
        </div>
        {scales.length === 0 && (
          <p className="py-4 text-center text-sm text-muted-foreground">
            Create a risk scale in Settings first — factors score entities
            against a scale.
          </p>
        )}
        {factors.length === 0 && scales.length > 0 && (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No risk factors yet. Typical examples: financial materiality,
            process complexity, change since last audit, fraud exposure.
          </p>
        )}
        <div className="grid gap-3 md:grid-cols-2">
          {factors.map((f) => (
            <Card key={f.id} className="border">
              <CardContent className="flex items-start justify-between gap-2 pt-6">
                <div>
                  <p className="font-medium">{f.name}</p>
                  <p className="text-xs text-muted-foreground">
                    Weight {parseFloat(f.weight)} · <Badge variant="outline">{f.scaleName}</Badge>
                  </p>
                  {f.description && (
                    <p className="mt-1 text-xs text-muted-foreground">{f.description}</p>
                  )}
                </div>
                <div className="flex gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setEditing(f);
                      setOpen(true);
                    }}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={async () => {
                      const r = await archiveRiskFactor({ id: f.id });
                      if (r?.serverError) toast.error(r.serverError);
                    }}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editing ? "Edit factor" : "New risk factor"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={onSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="factor-name">Name</Label>
                <Input id="factor-name" name="name" required defaultValue={editing?.name} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="factor-desc">Description</Label>
                <Input
                  id="factor-desc"
                  name="description"
                  defaultValue={editing?.description ?? ""}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="factor-weight">Weight</Label>
                  <Input
                    id="factor-weight"
                    name="weight"
                    type="number"
                    step="0.1"
                    min={0}
                    max={100}
                    required
                    defaultValue={editing ? parseFloat(editing.weight) : 1}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="factor-scale">Scale</Label>
                  <NativeSelect
                    id="factor-scale"
                    name="scaleId"
                    defaultValue={editing?.scaleId ?? scales[0]?.id}
                  >
                    {scales.map((s) => (
                      <NativeSelectOption key={s.id} value={s.id}>
                        {s.name}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={pending}>
                {pending ? "Saving…" : "Save factor"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
