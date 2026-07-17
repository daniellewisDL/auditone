"use client";

import { Plus, Trash2 } from "lucide-react";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { archiveRiskScale, saveRiskScale } from "@/modules/admin/actions";

type Level = { label: string; value: number; color: string };
type Scale = {
  id: string;
  name: string;
  type: "likelihood" | "impact" | "composite";
  description: string | null;
  levels: (Level & { id: string })[];
};

const DEFAULT_LEVELS: Level[] = [
  { label: "Low", value: 1, color: "#22c55e" },
  { label: "Moderate", value: 2, color: "#eab308" },
  { label: "High", value: 3, color: "#f97316" },
  { label: "Critical", value: 4, color: "#ef4444" },
];

export function ScalesTab({ scales }: { scales: Scale[] }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Scale | null>(null);
  const [levels, setLevels] = useState<Level[]>(DEFAULT_LEVELS);
  const [pending, setPending] = useState(false);

  function openFor(scale: Scale | null) {
    setEditing(scale);
    setLevels(
      scale ? scale.levels.map(({ label, value, color }) => ({ label, value, color })) : DEFAULT_LEVELS,
    );
    setOpen(true);
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setPending(true);
    const result = await saveRiskScale({
      id: editing?.id,
      name: String(form.get("name")),
      type: String(form.get("type")) as Scale["type"],
      description: String(form.get("description") || "") || undefined,
      levels,
    });
    setPending(false);
    if (result?.serverError || result?.validationErrors) {
      toast.error(result.serverError ?? "Check the scale levels and try again");
      return;
    }
    toast.success("Scale saved");
    setOpen(false);
  }

  return (
    <Card>
      <CardContent className="space-y-4 pt-6">
        <div className="flex justify-end">
          <Button onClick={() => openFor(null)}>New scale</Button>
        </div>
        {scales.length === 0 && (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No risk scales yet. Create one (e.g. a 4- or 5-point likelihood scale)
            — risk factors reference these.
          </p>
        )}
        <div className="grid gap-4 md:grid-cols-2">
          {scales.map((s) => (
            <Card key={s.id} className="border">
              <CardContent className="space-y-3 pt-6">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">{s.name}</p>
                    <p className="text-xs text-muted-foreground capitalize">{s.type}</p>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="outline" size="sm" onClick={() => openFor(s)}>
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={async () => {
                        const r = await archiveRiskScale({ id: s.id });
                        if (r?.serverError) toast.error(r.serverError);
                      }}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1">
                  {s.levels.map((l) => (
                    <Badge
                      key={l.id}
                      variant="outline"
                      style={{ borderColor: l.color, color: l.color }}
                    >
                      {l.label} ({l.value})
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>{editing ? "Edit scale" : "New risk scale"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={onSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="scale-name">Name</Label>
                <Input
                  id="scale-name"
                  name="name"
                  required
                  defaultValue={editing?.name}
                  placeholder="Impact (5-point)"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="scale-type">Type</Label>
                <NativeSelect id="scale-type" name="type" defaultValue={editing?.type ?? "composite"}>
                  <NativeSelectOption value="likelihood">Likelihood</NativeSelectOption>
                  <NativeSelectOption value="impact">Impact</NativeSelectOption>
                  <NativeSelectOption value="composite">Composite</NativeSelectOption>
                </NativeSelect>
              </div>
              <div className="space-y-2">
                <Label htmlFor="scale-desc">Description</Label>
                <Input id="scale-desc" name="description" defaultValue={editing?.description ?? ""} />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Levels (low → high)</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setLevels((ls) => [
                        ...ls,
                        { label: "", value: ls.length + 1, color: "#6b7280" },
                      ])
                    }
                  >
                    <Plus className="size-4" /> Level
                  </Button>
                </div>
                {levels.map((l, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Input
                      value={l.label}
                      placeholder="Label"
                      required
                      onChange={(e) =>
                        setLevels((ls) =>
                          ls.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)),
                        )
                      }
                    />
                    <Input
                      type="number"
                      className="w-20"
                      value={l.value}
                      min={0}
                      onChange={(e) =>
                        setLevels((ls) =>
                          ls.map((x, j) =>
                            j === i ? { ...x, value: Number(e.target.value) } : x,
                          ),
                        )
                      }
                    />
                    <input
                      type="color"
                      aria-label="Level color"
                      className="size-9 cursor-pointer rounded border"
                      value={l.color}
                      onChange={(e) =>
                        setLevels((ls) =>
                          ls.map((x, j) => (j === i ? { ...x, color: e.target.value } : x)),
                        )
                      }
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={levels.length <= 2}
                      onClick={() => setLevels((ls) => ls.filter((_, j) => j !== i))}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                ))}
              </div>
              <Button type="submit" className="w-full" disabled={pending}>
                {pending ? "Saving…" : "Save scale"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
