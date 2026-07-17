import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { requirePortalUser } from "@/server/auth/authorize";
import { PortalSignOut } from "@/components/portal-sign-out";

// The auditee portal is a hard wall: its own layout, its own scoped queries
// (modules/issues/portal-queries.ts), no shared navigation with the app shell.
export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requirePortalUser();

  return (
    <div className="flex min-h-svh flex-1 flex-col">
      <header className="border-b">
        <div className="mx-auto flex h-14 w-full max-w-4xl items-center justify-between px-4">
          <Link href="/portal" className="flex items-center gap-2 font-semibold">
            <ShieldCheck className="size-5 text-primary" aria-hidden />
            auditOne · Action Portal
          </Link>
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <span className="hidden sm:inline">{user.email}</span>
            <PortalSignOut />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-4xl flex-1 p-4 md:p-6">{children}</main>
    </div>
  );
}
