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
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { archiveRatingScheme, saveRatingScheme } from "@/modules/admin/actions";

type Level = { label: string; description?: string; color: string };
type Scheme = {
  id: string;
  name: string;
  kind: "issue_severity" | "engagement_opinion";
  description: string | null;
  levels: { id: string; label: string; description: string | null; color: string }[];
};

const KIND_LABELS = {
  issue_severity: "Issue severity",
  engagement_opinion: "Engagement opinion",
} as const;

const DEFAULT_LEVELS: Level[] = [
  { label: "Low", color: "#22c55e" },
  { label: "Medium", color: "#eab308" },
  { label: "High", color: "#f97316" },
  { label: "Critical", color: "#ef4444" },
];

export function RatingsTab({ schemes }: { schemes: Scheme[] }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Scheme | null>(null);
  const [levels, setLevels] = useState<Level[]>(DEFAULT_LEVELS);
  const [pending, setPending] = useState(false);

  function openFor(scheme: Scheme | null) {
    setEditing(scheme);
    setLevels(
      scheme
        ? scheme.levels.map((l) => ({
            label: l.label,
            description: l.description ?? undefined,
            color: l.color,
          }))
        : DEFAULT_LEVELS,
    );
    setOpen(true);
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setPending(true);
    const result = await saveRatingScheme({
      id: editing?.id,
      name: String(form.get("name")),
      kind: String(form.get("kind")) as Scheme["kind"],
      description: String(form.get("description") || "") || undefined,
      levels,
    });
    setPending(false);
    if (result?.serverError || result?.validationErrors) {
      toast.error(result.serverError ?? "Check the levels and try again");
      return;
    }
    toast.success("Rating scheme saved");
    setOpen(false);
  }

  return (
    <Card>
      <CardContent className="space-y-4 pt-6">
        <div className="flex justify-end">
          <Button onClick={() => openFor(null)}>New scheme</Button>
        </div>
        {schemes.length === 0 && (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No rating schemes yet. Create one for issue severity and one for
            engagement opinions.
          </p>
        )}
        <div className="grid gap-4 md:grid-cols-2">
          {schemes.map((s) => (
            <Card key={s.id} className="border">
              <CardContent className="space-y-3 pt-6">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">{s.name}</p>
                    <p className="text-xs text-muted-foreground">{KIND_LABELS[s.kind]}</p>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="outline" size="sm" onClick={() => openFor(s)}>
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={async () => {
                        const r = await archiveRatingScheme({ id: s.id });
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
                      {l.label}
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
              <DialogTitle>{editing ? "Edit scheme" : "New rating scheme"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={onSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="scheme-name">Name</Label>
                <Input
                  id="scheme-name"
                  name="name"
                  required
                  defaultValue={editing?.name}
                  placeholder="Issue severity"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="scheme-kind">Used for</Label>
                <NativeSelect
                  id="scheme-kind"
                  name="kind"
                  defaultValue={editing?.kind ?? "issue_severity"}
                >
                  <NativeSelectOption value="issue_severity">
                    Issue severity
                  </NativeSelectOption>
                  <NativeSelectOption value="engagement_opinion">
                    Engagement opinion
                  </NativeSelectOption>
                </NativeSelect>
              </div>
              <div className="space-y-2">
                <Label htmlFor="scheme-desc">Description</Label>
                <Input
                  id="scheme-desc"
                  name="description"
                  defaultValue={editing?.description ?? ""}
                />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Levels (best → worst)</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setLevels((ls) => [...ls, { label: "", color: "#6b7280" }])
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
                {pending ? "Saving…" : "Save scheme"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
