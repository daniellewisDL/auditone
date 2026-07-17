import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { hasAnyUsers } from "@/modules/admin/queries";
import { SetupForm } from "./setup-form";

export const metadata = { title: "Setup" };

export default async function SetupPage() {
  if (await hasAnyUsers()) redirect("/login");

  return (
    <main className="flex min-h-svh flex-1 items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <ShieldCheck className="size-10 text-primary" aria-hidden />
          <h1 className="text-2xl font-semibold tracking-tight">
            Welcome to auditOne
          </h1>
          <p className="text-sm text-muted-foreground">
            Create the administrator account to get started. You can invite
            your audit team afterwards.
          </p>
        </div>
        <SetupForm />
      </div>
    </main>
  );
}
