"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { FileText, Paperclip } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import {
  addReviewNote,
  approveWorkpaper,
  clearReviewNote,
  returnWorkpaperToDraft,
  saveWorkpaper,
  submitWorkpaperForReview,
} from "@/modules/engagements/actions";

type Note = {
  id: string;
  text: string;
  status: "open" | "cleared";
  authorName: string;
  createdAt: Date | string;
};

export function WorkpaperDetail({
  workpaper,
  notes,
  evidence,
  currentUserId,
}: {
  workpaper: { id: string; status: "draft" | "in_review" | "approved"; text: string; preparerId: string | null };
  notes: Note[];
  evidence: { id: string; filename: string; sizeBytes: number }[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const locked = workpaper.status === "approved";

  async function onSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    const result = await saveWorkpaper({
      id: workpaper.id,
      text: String(new FormData(e.currentTarget).get("text") || ""),
    });
    setPending(false);
    if (result?.serverError) toast.error(result.serverError);
    else toast.success("Workpaper saved");
  }

  async function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const data = new FormData();
    data.set("file", file);
    data.set("subjectType", "workpaper");
    data.set("subjectId", workpaper.id);
    setPending(true);
    const res = await fetch("/api/uploads", { method: "POST", body: data });
    setPending(false);
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      toast.error(body?.error ?? "Upload failed");
      return;
    }
    toast.success(`Uploaded ${file.name}`);
    if (fileRef.current) fileRef.current.value = "";
    router.refresh();
  }

  async function act(fn: () => Promise<{ serverError?: string } | null | undefined>, ok: string) {
    setPending(true);
    const result = await fn();
    setPending(false);
    if (result?.serverError) toast.error(result.serverError);
    else {
      toast.success(ok);
      router.refresh();
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="text-base">Content</CardTitle>
            <Badge
              variant={
                workpaper.status === "approved"
                  ? "default"
                  : workpaper.status === "in_review"
                    ? "outline"
                    : "secondary"
              }
            >
              {workpaper.status.replace("_", " ")}
            </Badge>
          </CardHeader>
          <CardContent>
            <form onSubmit={onSave} className="space-y-3">
              <Textarea
                name="text"
                rows={16}
                defaultValue={workpaper.text}
                disabled={locked}
                placeholder={
                  "Purpose\n…\n\nWork performed\n…\n\nResults\n…\n\nConclusion\n…"
                }
              />
              {!locked && (
                <Button type="submit" variant="outline" disabled={pending}>
                  Save content
                </Button>
              )}
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Sign-off</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {workpaper.status === "draft" && (
              <Button
                disabled={pending}
                onClick={() =>
                  act(
                    () => submitWorkpaperForReview({ id: workpaper.id }),
                    "Submitted for review",
                  )
                }
              >
                Submit for review (preparer sign-off)
              </Button>
            )}
            {workpaper.status === "in_review" && (
              <>
                <Button
                  disabled={pending || workpaper.preparerId === currentUserId}
                  onClick={() =>
                    act(() => approveWorkpaper({ id: workpaper.id }), "Workpaper approved")
                  }
                >
                  Approve (reviewer sign-off)
                </Button>
                <Button
                  variant="outline"
                  disabled={pending}
                  onClick={() =>
                    act(
                      () => returnWorkpaperToDraft({ id: workpaper.id }),
                      "Returned to draft",
                    )
                  }
                >
                  Return to draft
                </Button>
                {workpaper.preparerId === currentUserId && (
                  <p className="w-full text-xs text-muted-foreground">
                    You prepared this workpaper — a different reviewer must
                    approve it (IIA Std 12.3).
                  </p>
                )}
              </>
            )}
            {locked && (
              <p className="text-sm text-muted-foreground">
                Approved and locked. Content changes are no longer allowed.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Paperclip className="size-4" /> Evidence
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {evidence.length === 0 && (
              <p className="text-sm text-muted-foreground">No files attached.</p>
            )}
            <ul className="space-y-2">
              {evidence.map((f) => (
                <li key={f.id} className="flex items-center gap-2 text-sm">
                  <FileText className="size-4 shrink-0 text-muted-foreground" />
                  <a href={`/api/files/${f.id}`} className="truncate hover:underline">
                    {f.filename}
                  </a>
                  <span className="ml-auto shrink-0 text-xs text-muted-foreground">
                    {(f.sizeBytes / 1024).toFixed(0)} KB
                  </span>
                </li>
              ))}
            </ul>
            {!locked && (
              <div>
                <input
                  ref={fileRef}
                  type="file"
                  onChange={onUpload}
                  className="block w-full text-sm text-muted-foreground file:mr-3 file:rounded-md file:border file:bg-transparent file:px-3 file:py-1.5 file:text-sm file:font-medium"
                />
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Review notes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <form
              className="space-y-2"
              onSubmit={async (e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const text = String(new FormData(form).get("note") || "");
                if (!text) return;
                setPending(true);
                const r = await addReviewNote({ workpaperId: workpaper.id, text });
                setPending(false);
                if (r?.serverError) toast.error(r.serverError);
                else {
                  form.reset();
                  router.refresh();
                }
              }}
            >
              <Textarea name="note" rows={2} placeholder="Add a review note…" />
              <Button type="submit" variant="outline" size="sm" disabled={pending}>
                Add note
              </Button>
            </form>
            <ul className="space-y-2">
              {notes.map((n) => (
                <li key={n.id} className="rounded-md border p-2 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-muted-foreground">
                      {n.authorName} · {new Date(n.createdAt).toLocaleDateString()}
                    </span>
                    {n.status === "open" ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 px-2 text-xs"
                        onClick={() =>
                          act(() => clearReviewNote({ id: n.id }), "Note cleared")
                        }
                      >
                        Clear
                      </Button>
                    ) : (
                      <Badge variant="secondary" className="text-xs">
                        cleared
                      </Badge>
                    )}
                  </div>
                  <p className={n.status === "cleared" ? "text-muted-foreground line-through" : ""}>
                    {n.text}
                  </p>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
