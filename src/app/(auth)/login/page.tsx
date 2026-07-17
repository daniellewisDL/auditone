import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { getSession } from "@/server/auth/session";
import { hasAnyUsers } from "@/modules/admin/queries";
import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  const session = await getSession();
  if (session) redirect(session.user.role === "auditee" ? "/portal" : "/dashboard");
  if (!(await hasAnyUsers())) redirect("/setup");

  return (
    <main className="flex min-h-svh flex-1 items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <ShieldCheck className="size-10 text-primary" aria-hidden />
          <h1 className="text-2xl font-semibold tracking-tight">auditOne</h1>
          <p className="text-sm text-muted-foreground">
            Sign in to your internal audit workspace
          </p>
        </div>
        <LoginForm />
        <p className="text-center text-xs text-muted-foreground">
          Open-source internal audit management ·{" "}
          <Link
            href="https://github.com"
            className="underline underline-offset-2"
          >
            auditOne
          </Link>
        </p>
      </div>
    </main>
  );
}
