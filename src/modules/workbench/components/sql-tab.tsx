"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Link2, Play, Save } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { linkRunToWorkpaper, saveTest } from "@/modules/workbench/actions";

type SavedTest = {
  id: string;
  name: string;
  description: string | null;
  sqlText: string;
};

type QueryResult = {
  runId: string;
  columns: string[];
  rows: unknown[][];
  rowCount: number;
  truncated: boolean;
  durationMs: number;
};

export function SqlTab({
  tests,
  datasets,
  workpapers,
}: {
  tests: SavedTest[];
  datasets: { viewName: string; name: string }[];
  workpapers: { id: string; refNo: string; title: string; engagementTitle: string }[];
}) {
  const [sql, setSql] = useState("");
  const [result, setResult] = useState<QueryResult | null>(null);
  const [running, setRunning] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [activeTestId, setActiveTestId] = useState<string | null>(null);

  async function run(sqlText: string, savedTestId?: string) {
    setRunning(true);
    setResult(null);
    const res = await fetch("/api/workbench/query", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sql: sqlText, savedTestId }),
    });
    setRunning(false);
    const body = await res.json().catch(() => null);
    if (!res.ok) {
      toast.error(body?.error ?? "Query failed");
      return;
    }
    setResult(body);
  }

  async function onSaveTest(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const r = await saveTest({
      name: String(form.get("name")),
      description: String(form.get("description") || "") || undefined,
      sqlText: sql,
    });
    if (r?.serverError) toast.error(r.serverError);
    else {
      toast.success("Test saved — rerunnable from the list below");
      setSaveOpen(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">SQL editor (DuckDB)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {datasets.length > 0 ? (
            <p className="text-xs text-muted-foreground">
              Tables:{" "}
              {datasets.map((d) => (
                <code key={d.viewName} className="mr-2 rounded bg-muted px-1.5 py-0.5">
                  {d.viewName}
                </code>
              ))}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              Upload a dataset first — each becomes a queryable table.
            </p>
          )}
          <Textarea
            value={sql}
            onChange={(e) => setSql(e.target.value)}
            rows={6}
            className="font-mono text-sm"
            placeholder={
              datasets[0]
                ? `SELECT vendor, count(*) AS n, sum(amount) AS total\nFROM ${datasets[0].viewName}\nGROUP BY vendor HAVING count(*) > 1\nORDER BY total DESC`
                : "SELECT 1"
            }
          />
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={running || !sql.trim()}
              onClick={() => run(sql, activeTestId ?? undefined)}
            >
              <Play className="size-4" /> {running ? "Running…" : "Run"}
            </Button>
            <Button
              variant="outline"
              disabled={!sql.trim()}
              onClick={() => setSaveOpen(true)}
            >
              <Save className="size-4" /> Save as test
            </Button>
            {result && (
              <Button variant="outline" onClick={() => setLinkOpen(true)}>
                <Link2 className="size-4" /> Link result to workpaper
              </Button>
            )}
          </div>

          {result && (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">
                {result.rowCount.toLocaleString()} rows in {result.durationMs} ms
                {result.truncated && " (showing first 5,000)"}
              </p>
              <div className="max-h-96 overflow-auto rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      {result.columns.map((c) => (
                        <TableHead key={c} className="whitespace-nowrap">
                          {c}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {result.rows.slice(0, 200).map((row, i) => (
                      <TableRow key={i}>
                        {row.map((v, j) => (
                          <TableCell key={j} className="whitespace-nowrap text-xs">
                            {v === null ? "∅" : String(v)}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Saved tests</CardTitle>
        </CardHeader>
        <CardContent>
          {tests.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Save reusable analytics — duplicate payments, sequence gaps,
              segregation-of-duties checks — and rerun them each period.
            </p>
          ) : (
            <ul className="space-y-2">
              {tests.map((t) => (
                <li
                  key={t.id}
                  className="flex flex-wrap items-center gap-2 rounded-md border p-2"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{t.name}</p>
                    {t.description && (
                      <p className="text-xs text-muted-foreground">{t.description}</p>
                    )}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSql(t.sqlText);
                      setActiveTestId(t.id);
                      run(t.sqlText, t.id);
                    }}
                  >
                    <Play className="size-4" /> Run
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Dialog open={saveOpen} onOpenChange={setSaveOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Save as rerunnable test</DialogTitle>
          </DialogHeader>
          <form onSubmit={onSaveTest} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="test-name">Name</Label>
              <Input id="test-name" name="name" required placeholder="Duplicate payments check" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="test-desc">Description</Label>
              <Input id="test-desc" name="description" />
            </div>
            <Button type="submit" className="w-full">
              Save test
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={linkOpen} onOpenChange={setLinkOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Link result to workpaper</DialogTitle>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!result) return;
              const workpaperId = String(new FormData(e.currentTarget).get("workpaperId"));
              const r = await linkRunToWorkpaper({ testRunId: result.runId, workpaperId });
              if (r?.serverError) toast.error(r.serverError);
              else {
                toast.success("Result linked as evidence");
                setLinkOpen(false);
              }
            }}
          >
            <div className="space-y-2">
              <Label htmlFor="link-wp">Workpaper</Label>
              <NativeSelect id="link-wp" name="workpaperId" required>
                {workpapers.map((wp) => (
                  <NativeSelectOption key={wp.id} value={wp.id}>
                    {wp.refNo} — {wp.title} ({wp.engagementTitle})
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </div>
            <Button type="submit" className="w-full">
              Link
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
