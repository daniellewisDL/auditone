"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { setEngagementPhase, updateEngagement } from "@/modules/engagements/actions";

const PHASES = ["planning", "fieldwork", "reporting", "wrapup"] as const;
type Phase = (typeof PHASES)[number];

type Engagement = {
  id: string;
  phase: Phase;
  leadId: string | null;
  objective: string | null;
  startDate: string | null;
  endDate: string | null;
};

export function OverviewTab({
  engagement,
  teamUsers,
}: {
  engagement: Engagement;
  teamUsers: { id: string; name: string }[];
}) {
  const [pending, setPending] = useState(false);
  const currentIdx = PHASES.indexOf(engagement.phase);

  async function onPhaseClick(phase: Phase) {
    const result = await setEngagementPhase({ id: engagement.id, phase });
    if (result?.serverError) toast.error(result.serverError);
    else toast.success(`Phase: ${phase}`);
  }

  async function onSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setPending(true);
    const result = await updateEngagement({
      id: engagement.id,
      leadId: String(form.get("leadId") || "") || null,
      objective: String(form.get("objective") || "") || undefined,
      startDate: String(form.get("startDate") || "") || null,
      endDate: String(form.get("endDate") || "") || null,
    });
    setPending(false);
    if (result?.serverError) toast.error(result.serverError);
    else toast.success("Engagement updated");
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Phase</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-center gap-2">
            {PHASES.map((phase, i) => (
              <Button
                key={phase}
                variant={phase === engagement.phase ? "default" : "outline"}
                size="sm"
                className={cn("capitalize", i < currentIdx && "border-emerald-500")}
                onClick={() => onPhaseClick(phase)}
              >
                {i < currentIdx && <Check className="size-3 text-emerald-500" />}
                {phase}
              </Button>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Planning → fieldwork → reporting → wrap-up. Click a phase to move
            the engagement.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSave} className="max-w-xl space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="ov-lead">Lead</Label>
                <NativeSelect id="ov-lead" name="leadId" defaultValue={engagement.leadId ?? ""}>
                  <NativeSelectOption value="">—</NativeSelectOption>
                  {teamUsers.map((u) => (
                    <NativeSelectOption key={u.id} value={u.id}>
                      {u.name}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </div>
              <div className="space-y-2">
                <Label htmlFor="ov-start">Start</Label>
                <Input
                  id="ov-start"
                  name="startDate"
                  type="date"
                  defaultValue={engagement.startDate ?? ""}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ov-end">End</Label>
                <Input
                  id="ov-end"
                  name="endDate"
                  type="date"
                  defaultValue={engagement.endDate ?? ""}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="ov-objective">Objective</Label>
              <Textarea
                id="ov-objective"
                name="objective"
                rows={3}
                defaultValue={engagement.objective ?? ""}
              />
            </div>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Save"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
