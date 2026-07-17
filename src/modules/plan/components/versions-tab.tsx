"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

type Snapshot = {
  title: string;
  quarter: number | null;
  estimatedHours: number;
  status: string;
};

type Version = {
  id: string;
  versionNo: number;
  reason: string;
  approvedAt: Date | string;
  approvedByName: string | null;
  items: { planItemId: string; snapshot: unknown }[];
};

/** Read-time diff between two adjacent version snapshots. */
function diffVersions(current: Version, previous: Version | undefined) {
  if (!previous) return null;
  const prevById = new Map(
    previous.items.map((i) => [i.planItemId, i.snapshot as Snapshot]),
  );
  const currById = new Map(
    current.items.map((i) => [i.planItemId, i.snapshot as Snapshot]),
  );
  const added = current.items.filter((i) => !prevById.has(i.planItemId));
  const removed = previous.items.filter((i) => !currById.has(i.planItemId));
  const changed = current.items.filter((i) => {
    const prev = prevById.get(i.planItemId);
    if (!prev) return false;
    const curr = i.snapshot as Snapshot;
    return (
      prev.title !== curr.title ||
      prev.quarter !== curr.quarter ||
      prev.estimatedHours !== curr.estimatedHours ||
      prev.status !== curr.status
    );
  });
  return { added, removed, changed };
}

export function VersionsTab({ versions }: { versions: Version[] }) {
  if (versions.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="py-8 text-center text-sm text-muted-foreground">
            No approved versions yet. Approving the plan freezes version 1;
            each amendment adds another snapshot.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {versions.map((v, idx) => {
        const diff = diffVersions(v, versions[idx + 1]);
        return (
          <Card key={v.id}>
            <CardContent className="space-y-3 pt-6">
              <div className="flex flex-wrap items-center gap-2">
                <Badge>v{v.versionNo}</Badge>
                <span className="font-medium">{v.reason}</span>
                <span className="text-xs text-muted-foreground">
                  approved {new Date(v.approvedAt).toLocaleDateString()}
                  {v.approvedByName && ` by ${v.approvedByName}`} · {v.items.length} items
                </span>
              </div>
              {diff && (
                <div className="flex flex-wrap gap-3 text-sm">
                  <span className="text-emerald-600">+{diff.added.length} added</span>
                  <span className="text-red-600">−{diff.removed.length} removed</span>
                  <span className="text-amber-600">{diff.changed.length} changed</span>
                  {[...diff.added, ...diff.changed].slice(0, 6).map((i) => (
                    <Badge key={i.planItemId} variant="outline">
                      {(i.snapshot as Snapshot).title}
                    </Badge>
                  ))}
                </div>
              )}
              <ul className="grid gap-1 text-sm text-muted-foreground md:grid-cols-2">
                {v.items.map((i) => {
                  const s = i.snapshot as Snapshot;
                  return (
                    <li key={i.planItemId}>
                      {s.title} — {s.quarter ? `Q${s.quarter}` : "unscheduled"} ·{" "}
                      {s.estimatedHours}h · {s.status}
                    </li>
                  );
                })}
              </ul>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
