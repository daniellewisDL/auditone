"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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
import { Textarea } from "@/components/ui/textarea";
import { saveEntity } from "@/modules/universe/actions";

type EntityValues = {
  id?: string;
  parentId?: string | null;
  type: "division" | "process" | "entity";
  name?: string;
  description?: string | null;
  ownerName?: string | null;
  ownerEmail?: string | null;
  businessContext?: string | null;
  status?: "active" | "inactive";
};

export function EntityFormFields({
  entity,
  parents,
  onDone,
}: {
  entity: EntityValues | null;
  parents: { id: string; name: string; type: string }[];
  onDone?: () => void;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setPending(true);
    const result = await saveEntity({
      id: entity?.id,
      parentId: String(form.get("parentId") || "") || null,
      type: String(form.get("type")) as EntityValues["type"],
      name: String(form.get("name")),
      description: String(form.get("description") || "") || undefined,
      ownerName: String(form.get("ownerName") || "") || undefined,
      ownerEmail: String(form.get("ownerEmail") || ""),
      businessContext: String(form.get("businessContext") || "") || undefined,
      status: (String(form.get("status") || "active") as "active" | "inactive"),
    });
    setPending(false);
    if (result?.serverError || result?.validationErrors) {
      toast.error(result.serverError ?? "Check the form and try again");
      return;
    }
    toast.success("Entity saved");
    onDone?.();
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="ent-name">Name</Label>
        <Input id="ent-name" name="name" required defaultValue={entity?.name} />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="ent-type">Type</Label>
          <NativeSelect id="ent-type" name="type" defaultValue={entity?.type ?? "entity"}>
            <NativeSelectOption value="division">Division</NativeSelectOption>
            <NativeSelectOption value="process">Process</NativeSelectOption>
            <NativeSelectOption value="entity">Auditable entity</NativeSelectOption>
          </NativeSelect>
        </div>
        <div className="space-y-2">
          <Label htmlFor="ent-parent">Parent</Label>
          <NativeSelect id="ent-parent" name="parentId" defaultValue={entity?.parentId ?? ""}>
            <NativeSelectOption value="">— none (top level) —</NativeSelectOption>
            {parents
              .filter((p) => p.id !== entity?.id)
              .map((p) => (
                <NativeSelectOption key={p.id} value={p.id}>
                  {p.name}
                </NativeSelectOption>
              ))}
          </NativeSelect>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="ent-desc">Description</Label>
        <Textarea id="ent-desc" name="description" rows={3} defaultValue={entity?.description ?? ""} />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="ent-owner">Business owner</Label>
          <Input id="ent-owner" name="ownerName" defaultValue={entity?.ownerName ?? ""} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="ent-owner-email">Owner email</Label>
          <Input
            id="ent-owner-email"
            name="ownerEmail"
            type="email"
            defaultValue={entity?.ownerEmail ?? ""}
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="ent-context">Business context</Label>
        <Textarea
          id="ent-context"
          name="businessContext"
          rows={3}
          defaultValue={entity?.businessContext ?? ""}
          placeholder="Key systems, transaction volumes, regulatory considerations…"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="ent-status">Status</Label>
        <NativeSelect id="ent-status" name="status" defaultValue={entity?.status ?? "active"}>
          <NativeSelectOption value="active">Active</NativeSelectOption>
          <NativeSelectOption value="inactive">Inactive</NativeSelectOption>
        </NativeSelect>
      </div>
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Saving…" : "Save entity"}
      </Button>
    </form>
  );
}

export function NewEntityDialog({
  parents,
}: {
  parents: { id: string; name: string; type: string }[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>New entity</DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New auditable entity</DialogTitle>
        </DialogHeader>
        <EntityFormFields entity={null} parents={parents} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
