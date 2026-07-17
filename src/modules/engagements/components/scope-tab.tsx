"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { StandardRef } from "@/components/standard-ref";
import { saveScopeDoc } from "@/modules/engagements/actions";

export function ScopeTab({
  engagementId,
  scope,
}: {
  engagementId: string;
  scope: { content: unknown; status: "draft" | "final" } | null;
}) {
  const [pending, setPending] = useState(false);
  const initialText = ((scope?.content as { text?: string })?.text ?? "");

  async function save(status: "draft" | "final", form: HTMLFormElement) {
    const data = new FormData(form);
    setPending(true);
    const result = await saveScopeDoc({
      engagementId,
      text: String(data.get("text") || ""),
      status,
    });
    setPending(false);
    if (result?.serverError) toast.error(result.serverError);
    else toast.success(status === "final" ? "Scope finalized" : "Scope saved");
  }

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2 text-base">
          Objectives &amp; Scope <StandardRef ids={["13.3"]} />
        </CardTitle>
        {scope && (
          <Badge variant={scope.status === "final" ? "default" : "secondary"}>
            {scope.status}
          </Badge>
        )}
      </CardHeader>
      <CardContent>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            save("draft", e.currentTarget);
          }}
        >
          <Textarea
            name="text"
            rows={14}
            defaultValue={initialText}
            placeholder={
              "Objectives\n- …\n\nScope\n- In scope: …\n- Out of scope: …\n\nEngagement risk assessment summary\n- …"
            }
          />
          <div className="flex gap-2">
            <Button type="submit" variant="outline" disabled={pending}>
              Save draft
            </Button>
            <Button
              type="button"
              disabled={pending}
              onClick={(e) => save("final", (e.target as HTMLElement).closest("form")!)}
            >
              Save &amp; finalize
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
