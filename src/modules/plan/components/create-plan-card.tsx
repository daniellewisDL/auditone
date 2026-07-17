"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createPlan } from "@/modules/plan/actions";

export function CreatePlanCard({
  year,
  existingYears,
}: {
  year: number;
  existingYears: number[];
}) {
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setPending(true);
    const result = await createPlan({
      year: Number(form.get("year")),
      title: String(form.get("title")),
    });
    setPending(false);
    if (result?.serverError || result?.validationErrors) {
      toast.error(result.serverError ?? "Check the form");
      return;
    }
    toast.success("Plan created");
  }

  return (
    <Card>
      <CardContent className="space-y-6 pt-6">
        {existingYears.length > 0 && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            Existing plans:
            {existingYears.map((y) => (
              <Link key={y} href={`/plan?year=${y}`} className="underline underline-offset-2">
                {y}
              </Link>
            ))}
          </div>
        )}
        <form onSubmit={onSubmit} className="flex max-w-md items-end gap-3">
          <div className="space-y-2">
            <Label htmlFor="plan-year">Year</Label>
            <Input
              id="plan-year"
              name="year"
              type="number"
              defaultValue={year}
              min={2000}
              max={2100}
              className="w-28"
            />
          </div>
          <div className="flex-1 space-y-2">
            <Label htmlFor="plan-title">Title</Label>
            <Input
              id="plan-title"
              name="title"
              required
              placeholder={`${year} Internal Audit Plan`}
            />
          </div>
          <Button type="submit" disabled={pending}>
            {pending ? "Creating…" : "Create plan"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
