"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { instantiateWorkProgram, updateStep } from "@/modules/engagements/actions";

type Step = {
  id: string;
  sortOrder: number;
  description: string;
  assignedTo: string | null;
  assignedToName: string | null;
  status: "not_started" | "in_progress" | "complete" | "not_applicable";
  conclusion: string | null;
};

export function WorkProgramTab({
  engagementId,
  program,
  steps,
  templates,
  teamUsers,
}: {
  engagementId: string;
  program: { id: string; name: string } | null;
  steps: Step[];
  templates: { id: string; name: string }[];
  teamUsers: { id: string; name: string }[];
}) {
  const [pending, setPending] = useState(false);
  const [conclusionFor, setConclusionFor] = useState<Step | null>(null);

  if (!program) {
    return (
      <Card>
        <CardContent className="space-y-4 pt-6">
          <p className="text-sm text-muted-foreground">
            Instantiate the work program from a template (IIA Std 13.6). Manage
            templates in Settings.
          </p>
          {templates.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No work program templates exist yet — create one in Settings →
              Templates.
            </p>
          ) : (
            <form
              className="flex max-w-md items-end gap-3"
              onSubmit={async (e) => {
                e.preventDefault();
                const templateId = String(new FormData(e.currentTarget).get("templateId"));
                setPending(true);
                const result = await instantiateWorkProgram({ engagementId, templateId });
                setPending(false);
                if (result?.serverError) toast.error(result.serverError);
                else toast.success("Work program created");
              }}
            >
              <div className="flex-1 space-y-2">
                <NativeSelect name="templateId" required>
                  {templates.map((t) => (
                    <NativeSelectOption key={t.id} value={t.id}>
                      {t.name}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </div>
              <Button type="submit" disabled={pending}>
                {pending ? "Creating…" : "Create from template"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{program.name}</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-8">#</TableHead>
              <TableHead>Step</TableHead>
              <TableHead>Assignee</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-28" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {steps.map((s, i) => (
              <TableRow key={s.id}>
                <TableCell className="text-muted-foreground">{i + 1}</TableCell>
                <TableCell className="max-w-md whitespace-normal">
                  {s.description}
                  {s.conclusion && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Conclusion: {s.conclusion}
                    </p>
                  )}
                </TableCell>
                <TableCell>
                  <NativeSelect
                    value={s.assignedTo ?? ""}
                    className="w-36"
                    onChange={async (e) => {
                      const r = await updateStep({
                        id: s.id,
                        assignedTo: e.target.value || null,
                      });
                      if (r?.serverError) toast.error(r.serverError);
                    }}
                  >
                    <NativeSelectOption value="">—</NativeSelectOption>
                    {teamUsers.map((u) => (
                      <NativeSelectOption key={u.id} value={u.id}>
                        {u.name}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                </TableCell>
                <TableCell>
                  <NativeSelect
                    value={s.status}
                    className="w-36"
                    onChange={async (e) => {
                      const r = await updateStep({
                        id: s.id,
                        status: e.target.value as Step["status"],
                      });
                      if (r?.serverError) toast.error(r.serverError);
                    }}
                  >
                    <NativeSelectOption value="not_started">Not started</NativeSelectOption>
                    <NativeSelectOption value="in_progress">In progress</NativeSelectOption>
                    <NativeSelectOption value="complete">Complete</NativeSelectOption>
                    <NativeSelectOption value="not_applicable">N/A</NativeSelectOption>
                  </NativeSelect>
                </TableCell>
                <TableCell>
                  <Button variant="outline" size="sm" onClick={() => setConclusionFor(s)}>
                    Conclude
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {conclusionFor && (
          <form
            className="mt-4 space-y-2 rounded-md border p-3"
            onSubmit={async (e) => {
              e.preventDefault();
              const conclusion = String(new FormData(e.currentTarget).get("conclusion"));
              setPending(true);
              const r = await updateStep({ id: conclusionFor.id, conclusion });
              setPending(false);
              if (r?.serverError) toast.error(r.serverError);
              else {
                toast.success("Conclusion saved");
                setConclusionFor(null);
              }
            }}
          >
            <p className="text-sm font-medium">Conclusion — {conclusionFor.description}</p>
            <Textarea
              name="conclusion"
              rows={3}
              required
              defaultValue={conclusionFor.conclusion ?? ""}
            />
            <div className="flex gap-2">
              <Button type="submit" size="sm" disabled={pending}>
                Save
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setConclusionFor(null)}
              >
                Cancel
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
