"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { createUserAction, updateUserAction } from "@/app/actions/admin";
import { Button } from "@/components/shadcn/button";
import { Input } from "@/components/shadcn/input";
import { Label } from "@/components/shadcn/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/shadcn/select";
import { Separator } from "@/components/shadcn/separator";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/shadcn/sheet";
import { Switch } from "@/components/shadcn/switch";
import type { ApiAdminUser, UserRole } from "@/lib/api/types";
import { roleLabel } from "./roles";


const roleHelp: Record<UserRole, string> = {
  CUSTOMER: "Books trips. No admin access.",
  STAFF: "Can manage bookings, payments and enquiries. Cannot edit trips or users.",
  ADMIN: "Full access, including trips, destinations and users.",
};

/** Create a user (no `user`) or edit one. Only admins may save; staff see it read-only. */
export function UserSheet({
  user,
  open,
  onOpenChange,
  canEdit,
  isSelf,
}: {
  user: ApiAdminUser | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  canEdit: boolean;
  isSelf: boolean;
}) {
  const creating = !user;
  const [pending, start] = useTransition();
  const [phone, setPhone] = useState(user ? user.phone.slice(2) : "");
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [role, setRole] = useState<UserRole>(user?.role ?? "CUSTOMER");
  const [active, setActive] = useState(user?.isActive ?? true);
  const [error, setError] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (creating && !/^[6-9]\d{9}$/.test(phone)) return setError("Enter a valid 10-digit mobile number.");
    if (name.trim() && name.trim().length < 2) return setError("Name needs at least 2 characters.");
    start(async () => {
      const res = creating
        ? await createUserAction({ phone, name: name.trim(), email: email.trim(), role })
        : await updateUserAction(user.id, {
            name: name.trim() || null,
            email: email.trim() || null,
            role,
            isActive: active,
          });
      if (!res.ok) return setError(res.error);
      toast.success(creating ? "User added. They can log in with a WhatsApp code." : "User updated");
      onOpenChange(false);
    });
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
        <form onSubmit={submit} className="flex min-h-full flex-col">
          <SheetHeader>
            <SheetTitle className="font-serif text-2xl font-normal">
              {creating ? "Add a user" : user.name || `+${user.phone}`}
            </SheetTitle>
            <SheetDescription>
              {creating
                ? "Add a team member or customer by phone. They sign in with a WhatsApp code; no password is needed."
                : `Joined ${new Date(user.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}`}
            </SheetDescription>
          </SheetHeader>

          <fieldset disabled={!canEdit || pending} className="flex-1 space-y-4 px-4">
            <div className="space-y-1.5">
              <Label htmlFor="u-phone">Mobile number</Label>
              <div className="flex gap-2">
                <span className="flex items-center rounded-md border bg-muted px-3 text-sm">+91</span>
                <Input
                  id="u-phone"
                  inputMode="numeric"
                  disabled={!creating}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="u-name">Name</Label>
              <Input id="u-name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="u-email">Email</Label>
              <Input id="u-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Role</Label>
              <Select value={role} onValueChange={(v) => setRole(v as UserRole)} disabled={isSelf}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(roleLabel) as UserRole[]).map((r) => (
                    <SelectItem key={r} value={r}>{roleLabel[r]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">{isSelf ? "You cannot change your own role." : roleHelp[role]}</p>
            </div>
            {!creating && (
              <label className="flex items-center justify-between gap-3 rounded-md border bg-card p-3 text-sm">
                <span>
                  <span className="block font-medium">Account active</span>
                  <span className="text-muted-foreground">Disabling signs them out everywhere.</span>
                </span>
                <Switch checked={active} onCheckedChange={setActive} disabled={isSelf || !canEdit} />
              </label>
            )}
            {!creating && (
              <>
                <Separator />
                <dl className="grid grid-cols-2 gap-3 text-sm">
                  <div><dt className="text-muted-foreground">Bookings</dt><dd className="font-medium">{user.bookingsCount}</dd></div>
                  <div>
                    <dt className="text-muted-foreground">Last login</dt>
                    <dd className="font-medium">{user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleDateString("en-IN", { dateStyle: "medium" }) : "Never"}</dd>
                  </div>
                </dl>
                {user.bookingsCount > 0 && (
                  <Link href={`/admin/bookings?q=${user.phone.slice(2)}`} className="text-sm underline underline-offset-4">
                    View their bookings →
                  </Link>
                )}
              </>
            )}
            {!canEdit && <p className="text-sm text-muted-foreground">Only admins can change users.</p>}
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          </fieldset>

          {canEdit && (
            <SheetFooter className="border-t">
              <Button type="submit" disabled={pending}>
                {pending && <Loader2 className="animate-spin" />} {creating ? "Add user" : "Save changes"}
              </Button>
            </SheetFooter>
          )}
        </form>
      </SheetContent>
    </Sheet>
  );
}
