import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  getEngagementFormOptions,
  listEngagements,
} from "@/modules/engagements/queries";
import { NewEngagementDialog } from "@/modules/engagements/components/new-engagement-dialog";

export const metadata = { title: "Engagements" };

const PHASE_COLORS: Record<string, string> = {
  planning: "#3b82f6",
  fieldwork: "#f59e0b",
  reporting: "#8b5cf6",
  wrapup: "#22c55e",
};

export default async function EngagementsPage() {
  const [rows, options] = await Promise.all([
    listEngagements(),
    getEngagementFormOptions(),
  ]);

  return (
    <>
      <PageHeader
        title="Engagements"
        description="Plan and execute audits: scope, risk & control matrix, work programs, workpapers, and sign-off."
        standards={["13.3", "13.6", "14.6", "12.3"]}
        actions={<NewEngagementDialog options={options} />}
      />
      <Card>
        <CardContent className="pt-6">
          {rows.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No engagements yet. Create one from an approved plan item or
              standalone.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Engagement</TableHead>
                  <TableHead>Entity</TableHead>
                  <TableHead>Phase</TableHead>
                  <TableHead>Lead</TableHead>
                  <TableHead>Dates</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell className="font-medium">
                      <Link href={`/engagements/${e.id}`} className="hover:underline">
                        {e.title}
                      </Link>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{e.entityName}</TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        style={{
                          borderColor: PHASE_COLORS[e.phase],
                          color: PHASE_COLORS[e.phase],
                        }}
                      >
                        {e.phase}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {e.leadName ?? "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {e.startDate ?? "…"} → {e.endDate ?? "…"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </>
  );
}
