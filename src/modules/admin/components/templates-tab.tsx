"use client";

import { Trash2 } from "lucide-react";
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
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { archiveTemplate, saveTemplate } from "@/modules/admin/actions";

type Template = {
  id: string;
  name: string;
  type: "work_program" | "report" | "scope_doc";
  description: string | null;
  content: unknown;
};

const TYPE_LABELS = {
  work_program: "Work program",
  report: "Report",
  scope_doc: "Scope document",
} as const;

export function TemplatesTab({ templates }: { templates: Template[] }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Template | null>(null);
  const [pending, setPending] = useState(false);

  function itemsOf(t: Template | null): string {
    if (!t) return "";
    const content = t.content as { items?: string[] } | null;
    return (content?.items ?? []).join("\n");
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const items = String(form.get("items") || "")
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    setPending(true);
    const result = await saveTemplate({
      id: editing?.id,
      name: String(form.get("name")),
      type: String(form.get("type")) as Template["type"],
      description: String(form.get("description") || "") || undefined,
      items,
    });
    setPending(false);
    if (result?.serverError || result?.validationErrors) {
      toast.error(result.serverError ?? "Add at least one line");
      return;
    }
    toast.success("Template saved");
    setOpen(false);
  }

  return (
    <Card>
      <CardContent className="space-y-4 pt-6">
        <div className="flex justify-end">
          <Button
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
          >
            New template
          </Button>
        </div>
        {templates.length === 0 && (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No templates yet. Work program templates seed engagement programs;
            report and scope templates prefill documents.
          </p>
        )}
        <div className="grid gap-4 md:grid-cols-2">
          {templates.map((t) => (
            <Card key={t.id} className="border">
              <CardContent className="flex items-start justify-between gap-2 pt-6">
                <div>
                  <p className="font-medium">{t.name}</p>
                  <Badge variant="secondary" className="mt-1">
                    {TYPE_LABELS[t.type]}
                  </Badge>
                  {t.description && (
                    <p className="mt-2 text-xs text-muted-foreground">{t.description}</p>
                  )}
                </div>
                <div className="flex gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setEditing(t);
                      setOpen(true);
                    }}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={async () => {
                      const r = await archiveTemplate({ id: t.id });
                      if (r?.serverError) toast.error(r.serverError);
                    }}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>{editing ? "Edit template" : "New template"}</DialogTitle>
              <DialogDescription>
                One item per line — steps for a work program, sections for a
                report or scope document.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={onSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="tmpl-name">Name</Label>
                <Input id="tmpl-name" name="name" required defaultValue={editing?.name} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tmpl-type">Type</Label>
                <NativeSelect
                  id="tmpl-type"
                  name="type"
                  defaultValue={editing?.type ?? "work_program"}
                >
                  <NativeSelectOption value="work_program">Work program</NativeSelectOption>
                  <NativeSelectOption value="report">Report</NativeSelectOption>
                  <NativeSelectOption value="scope_doc">Scope document</NativeSelectOption>
                </NativeSelect>
              </div>
              <div className="space-y-2">
                <Label htmlFor="tmpl-desc">Description</Label>
                <Input
                  id="tmpl-desc"
                  name="description"
                  defaultValue={editing?.description ?? ""}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tmpl-items">Items (one per line)</Label>
                <Textarea
                  id="tmpl-items"
                  name="items"
                  rows={8}
                  required
                  defaultValue={itemsOf(editing)}
                  placeholder={"Understand the process\nIdentify key controls\nTest control design"}
                />
              </div>
              <Button type="submit" className="w-full" disabled={pending}>
                {pending ? "Saving…" : "Save template"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
