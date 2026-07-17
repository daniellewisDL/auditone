import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getDataset } from "@/modules/workbench/queries";

export const metadata = { title: "Dataset" };

export default async function DatasetPage({
  params,
}: {
  params: Promise<{ datasetId: string }>;
}) {
  const { datasetId } = await params;
  const dataset = await getDataset(datasetId);
  if (!dataset) notFound();

  return (
    <>
      <div>
        <Button variant="ghost" size="sm" render={<Link href="/workbench" />}>
          <ArrowLeft className="size-4" /> Workbench
        </Button>
      </div>
      <PageHeader
        title={dataset.name}
        description={`SQL table: ${dataset.viewName} · ${dataset.rowCount?.toLocaleString() ?? "?"} rows`}
        standards={["14.1"]}
        actions={
          <Badge variant={dataset.ingestStatus === "ready" ? "default" : "secondary"}>
            {dataset.ingestStatus}
          </Badge>
        }
      />
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Column profile</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Column</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="text-right">Null %</TableHead>
                <TableHead className="text-right">Distinct</TableHead>
                <TableHead>Min</TableHead>
                <TableHead>Max</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {dataset.columns.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-mono text-sm">{c.name}</TableCell>
                  <TableCell className="text-muted-foreground">{c.inferredType}</TableCell>
                  <TableCell className="text-right">{c.nullPct ?? 0}%</TableCell>
                  <TableCell className="text-right">
                    {c.distinctCount?.toLocaleString() ?? "—"}
                  </TableCell>
                  <TableCell className="max-w-40 truncate text-xs text-muted-foreground">
                    {c.minValue ?? "—"}
                  </TableCell>
                  <TableCell className="max-w-40 truncate text-xs text-muted-foreground">
                    {c.maxValue ?? "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  );
}
