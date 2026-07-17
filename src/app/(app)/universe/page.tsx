import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { buildEntityTree, listEntities } from "@/modules/universe/queries";
import { EntityTree } from "@/modules/universe/components/entity-tree";
import { NewEntityDialog } from "@/modules/universe/components/entity-form";

export const metadata = { title: "Audit Universe" };

export default async function UniversePage() {
  const rows = await listEntities();
  const tree = buildEntityTree(rows);

  return (
    <>
      <PageHeader
        title="Audit Universe"
        description="Auditable entities in a division → process → entity hierarchy, with profiles and business context."
        standards={["9.1"]}
        actions={
          <NewEntityDialog
            parents={rows.map((r) => ({ id: r.id, name: r.name, type: r.type }))}
          />
        }
      />
      <Card>
        <CardContent className="pt-6">
          <EntityTree tree={tree} />
        </CardContent>
      </Card>
    </>
  );
}
