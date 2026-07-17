"use client";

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
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ROLES, type Role } from "@/lib/permissions";
import { inviteUser, updateUser } from "@/modules/admin/actions";

type UserRow = {
  id: string;
  name: string;
  email: string;
  role: Role;
  availableHoursPerYear: number;
};

const ROLE_LABELS: Record<Role, string> = {
  admin: "Admin",
  audit_manager: "Audit Manager",
  auditor: "Auditor",
  auditee: "Auditee (portal)",
};

export function UsersTab({
  users,
  currentUserId,
}: {
  users: UserRow[];
  currentUserId: string;
}) {
  const [inviteOpen, setInviteOpen] = useState(false);
  const [tempPassword, setTempPassword] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onInvite(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setPending(true);
    const result = await inviteUser({
      name: String(form.get("name")),
      email: String(form.get("email")),
      role: String(form.get("role")) as Role,
      availableHoursPerYear: Number(form.get("hours") || 1600),
    });
    setPending(false);
    if (result?.data?.tempPassword) {
      setTempPassword(result.data.tempPassword);
    } else {
      toast.error(result?.serverError ?? "Could not create the user");
    }
  }

  async function onRoleChange(user: UserRow, role: Role) {
    const result = await updateUser({
      userId: user.id,
      role,
      availableHoursPerYear: user.availableHoursPerYear,
    });
    if (result?.serverError) toast.error(result.serverError);
    else toast.success(`${user.name} is now ${ROLE_LABELS[role]}`);
  }

  return (
    <Card>
      <CardContent className="space-y-4 pt-6">
        <div className="flex justify-end">
          <Dialog
            open={inviteOpen}
            onOpenChange={(open) => {
              setInviteOpen(open);
              if (!open) setTempPassword(null);
            }}
          >
            <DialogTrigger render={<Button />}>Add user</DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add user</DialogTitle>
                <DialogDescription>
                  Creates an account with a one-time temporary password you
                  share with them directly.
                </DialogDescription>
              </DialogHeader>
              {tempPassword ? (
                <div className="space-y-3">
                  <p className="text-sm">
                    Account created. Share this temporary password now — it is
                    not shown again:
                  </p>
                  <code className="block rounded bg-muted p-3 text-center text-lg font-semibold tracking-wide">
                    {tempPassword}
                  </code>
                  <Button className="w-full" onClick={() => setInviteOpen(false)}>
                    Done
                  </Button>
                </div>
              ) : (
                <form onSubmit={onInvite} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="invite-name">Name</Label>
                    <Input id="invite-name" name="name" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="invite-email">Email</Label>
                    <Input id="invite-email" name="email" type="email" required />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="invite-role">Role</Label>
                      <NativeSelect id="invite-role" name="role" defaultValue="auditor">
                        {ROLES.map((r) => (
                          <NativeSelectOption key={r} value={r}>
                            {ROLE_LABELS[r]}
                          </NativeSelectOption>
                        ))}
                      </NativeSelect>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="invite-hours">Hours / year</Label>
                      <Input
                        id="invite-hours"
                        name="hours"
                        type="number"
                        defaultValue={1600}
                        min={0}
                        max={4000}
                      />
                    </div>
                  </div>
                  <Button type="submit" className="w-full" disabled={pending}>
                    {pending ? "Creating…" : "Create account"}
                  </Button>
                </form>
              )}
            </DialogContent>
          </Dialog>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead className="text-right">Hours / year</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((u) => (
              <TableRow key={u.id}>
                <TableCell className="font-medium">
                  {u.name}
                  {u.id === currentUserId && (
                    <Badge variant="secondary" className="ml-2">
                      you
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="text-muted-foreground">{u.email}</TableCell>
                <TableCell>
                  <NativeSelect
                    value={u.role}
                    onChange={(e) => onRoleChange(u, e.target.value as Role)}
                    disabled={u.id === currentUserId}
                    className="w-44"
                  >
                    {ROLES.map((r) => (
                      <NativeSelectOption key={r} value={r}>
                        {ROLE_LABELS[r]}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                </TableCell>
                <TableCell className="text-right">{u.availableHoursPerYear}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
