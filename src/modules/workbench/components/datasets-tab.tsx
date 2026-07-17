"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type Dataset = {
  id: string;
  name: string;
  viewName: string;
  rowCount: number | null;
  ingestStatus: "pending" | "processing" | "ready" | "failed";
  ingestError: string | null;
  createdAt: string;
};

export function DatasetsTab({ datasets }: { datasets: Dataset[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  async function onUpload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) {
      toast.error("Choose a CSV or Excel file");
      return;
    }
    setPending(true);
    const res = await fetch("/api/workbench/upload", { method: "POST", body: form });
    setPending(false);
    const body = await res.json().catch(() => null);
    if (!res.ok) {
      toast.error(body?.error ?? "Upload failed");
      return;
    }
    toast.success("Dataset ingested and profiled");
    setOpen(false);
    router.refresh();
  }

  return (
    <Card>
      <CardContent className="space-y-4 pt-6">
        <div className="flex justify-end">
          <Button onClick={() => setOpen(true)}>Upload dataset</Button>
        </div>
        {datasets.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Upload CSV or Excel extracts (GL entries, vendor master, access
            listings…). They are profiled automatically and queryable with SQL.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Dataset</TableHead>
                <TableHead>SQL table</TableHead>
                <TableHead className="text-right">Rows</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Uploaded</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {datasets.map((d) => (
                <TableRow key={d.id}>
                  <TableCell className="font-medium">
                    <Link href={`/workbench/${d.id}`} className="hover:underline">
                      {d.name}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
                      {d.viewName}
                    </code>
                  </TableCell>
                  <TableCell className="text-right">
                    {d.rowCount?.toLocaleString() ?? "—"}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        d.ingestStatus === "ready"
                          ? "default"
                          : d.ingestStatus === "failed"
                            ? "destructive"
                            : "secondary"
                      }
                    >
                      {d.ingestStatus}
                    </Badge>
                    {d.ingestError && (
                      <p className="mt-1 text-xs text-red-600">{d.ingestError}</p>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {new Date(d.createdAt).toLocaleDateString()}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Upload dataset</DialogTitle>
              <DialogDescription>
                CSV or Excel (first worksheet). Stored as parquet and profiled
                on upload.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={onUpload} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="ds-name">Name</Label>
                <Input id="ds-name" name="name" required placeholder="P2P transactions FY26" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ds-file">File</Label>
                <input
                  id="ds-file"
                  name="file"
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  required
                  className="block w-full text-sm text-muted-foreground file:mr-3 file:rounded-md file:border file:bg-transparent file:px-3 file:py-1.5 file:text-sm file:font-medium"
                />
              </div>
              <Button type="submit" className="w-full" disabled={pending}>
                {pending ? "Ingesting…" : "Upload & ingest"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
