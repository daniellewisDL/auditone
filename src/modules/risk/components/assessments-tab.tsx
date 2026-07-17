"use client";

import { useRouter } from "next/navigation";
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
import { finalizeAssessment, scoreEntity } from "@/modules/risk/actions";

type Row = {
  entityId: string;
  entityName: string;
  entityType: string;
  assessmentId: string | null;
  status: "draft" | "final" | null;
  compositeScore: string | null;
};

type Factor = {
  id: string;
  name: string;
  weight: string;
  levels: { id: string; label: string; value: number; color: string }[];
};

export function AssessmentsTab({
  period,
  rows,
  factors,
}: {
  period: string;
  rows: Row[];
  factors: Factor[];
}) {
  const router = useRouter();
  const [scoring, setScoring] = useState<Row | null>(null);
  const [pending, setPending] = useState(false);

  const maxComposite = factors.reduce(
    (sum, f) => sum + parseFloat(f.weight) * Math.max(...f.levels.map((l) => l.value), 0),
    0,
  );

  function scoreColor(score: number): string {
    if (maxComposite === 0) return "#6b7280";
    const pct = score / maxComposite;
    if (pct >= 0.75) return "#ef4444";
    if (pct >= 0.5) return "#f97316";
    if (pct >= 0.25) return "#eab308";
    return "#22c55e";
  }

  async function onScore(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!scoring) return;
    const form = new FormData(e.currentTarget);
    const scores = factors.map((f) => ({
      factorId: f.id,
      levelId: String(form.get(`level-${f.id}`)),
      rationale: String(form.get(`rationale-${f.id}`) || "") || undefined,
    }));
    if (scores.some((s) => !s.levelId)) {
      toast.error("Pick a level for every factor");
      return;
    }
    setPending(true);
    const result = await scoreEntity({ entityId: scoring.entityId, period, scores });
    setPending(false);
    if (result?.serverError || result?.validationErrors) {
      toast.error(result.serverError ?? "Could not save scores");
      return;
    }
    toast.success(`${scoring.entityName} scored for ${period}`);
    setScoring(null);
  }

  async function onFinalize(row: Row) {
    if (!row.assessmentId) return;
    const result = await finalizeAssessment({ assessmentId: row.assessmentId });
    if (result?.serverError) toast.error(result.serverError);
    else toast.success(`${row.entityName} finalized — score frozen`);
  }

  return (
    <Card>
      <CardContent className="space-y-4 pt-6">
        <form
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const p = String(new FormData(e.currentTarget).get("period"));
            router.push(`/risk?period=${encodeURIComponent(p)}`);
          }}
        >
          <div className="space-y-1">
            <Label htmlFor="period-input">Period</Label>
            <Input
              id="period-input"
              name="period"
              defaultValue={period}
              className="w-32"
              pattern="\d{4}(-Q[1-4])?"
              title="2026 or 2026-Q3"
            />
          </div>
          <Button type="submit" variant="outline">
            Switch
          </Button>
        </form>

        {factors.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Define risk factors first (Risk Factors tab), then score entities here.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Entity</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Composite</TableHead>
                <TableHead className="w-48" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.entityId}>
                  <TableCell className="font-medium">
                    {row.entityName}
                    <span className="ml-2 text-xs capitalize text-muted-foreground">
                      {row.entityType}
                    </span>
                  </TableCell>
                  <TableCell>
                    {row.status ? (
                      <Badge variant={row.status === "final" ? "default" : "secondary"}>
                        {row.status}
                      </Badge>
                    ) : (
                      <span className="text-xs text-muted-foreground">not scored</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {row.compositeScore ? (
                      <Badge
                        variant="outline"
                        style={{
                          borderColor: scoreColor(parseFloat(row.compositeScore)),
                          color: scoreColor(parseFloat(row.compositeScore)),
                        }}
                      >
                        {parseFloat(row.compositeScore).toFixed(1)}
                      </Badge>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      {row.status !== "final" && (
                        <Button variant="outline" size="sm" onClick={() => setScoring(row)}>
                          {row.status === "draft" ? "Rescore" : "Score"}
                        </Button>
                      )}
                      {row.status === "draft" && (
                        <Button size="sm" onClick={() => onFinalize(row)}>
                          Finalize
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        <Dialog open={!!scoring} onOpenChange={(o) => !o && setScoring(null)}>
          <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
            <DialogHeader>
              <DialogTitle>
                Score {scoring?.entityName} — {period}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={onScore} className="space-y-5">
              {factors.map((f) => (
                <div key={f.id} className="space-y-2 rounded-md border p-3">
                  <div className="flex items-center justify-between">
                    <Label htmlFor={`level-${f.id}`}>{f.name}</Label>
                    <span className="text-xs text-muted-foreground">
                      weight {parseFloat(f.weight)}
                    </span>
                  </div>
                  <NativeSelect id={`level-${f.id}`} name={`level-${f.id}`} required>
                    <NativeSelectOption value="">Select level…</NativeSelectOption>
                    {f.levels.map((l) => (
                      <NativeSelectOption key={l.id} value={l.id}>
                        {l.label} ({l.value})
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                  <Textarea
                    name={`rationale-${f.id}`}
                    rows={2}
                    placeholder="Rationale (recommended)"
                  />
                </div>
              ))}
              <Button type="submit" className="w-full" disabled={pending}>
                {pending ? "Saving…" : "Save draft scores"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
