import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getEntity, listEntities } from "@/modules/universe/queries";
import { EntityFormFields } from "@/modules/universe/components/entity-form";
import { ArchiveEntityButton } from "@/modules/universe/components/archive-entity-button";

export const metadata = { title: "Entity" };

export default async function EntityPage({
  params,
}: {
  params: Promise<{ entityId: string }>;
}) {
  const { entityId } = await params;
  const [entity, all] = await Promise.all([getEntity(entityId), listEntities()]);
  if (!entity || entity.archivedAt) notFound();

  return (
    <>
      <div>
        <Button variant="ghost" size="sm" render={<Link href="/universe" />}>
          <ArrowLeft className="size-4" /> Audit Universe
        </Button>
      </div>
      <PageHeader
        title={entity.name}
        description={`${entity.type[0].toUpperCase()}${entity.type.slice(1)} profile`}
        standards={["9.1"]}
        actions={<ArchiveEntityButton entityId={entity.id} />}
      />
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Profile</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="max-w-2xl">
            <EntityFormFields
              entity={entity}
              parents={all.map((r) => ({ id: r.id, name: r.name, type: r.type }))}
            />
          </div>
        </CardContent>
      </Card>
    </>
  );
}
