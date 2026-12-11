"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { LayoutDashboard, LogOut, Ticket, UserRound } from "lucide-react";
import { toast } from "sonner";
import { logoutAction } from "@/app/actions/auth";
import { LoginLink } from "@/components/auth/LoginDialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/shadcn/dropdown-menu";

export type MenuUser = { phone: string; role: "CUSTOMER" | "STAFF" | "ADMIN" };

export function useLogout() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const logout = () =>
    start(async () => {
      await logoutAction();
      toast.success("Signed out");
      router.replace("/");
      router.refresh();
    });
  return { logout, pending };
}

/** Desktop header: account dropdown for a signed-in visitor. */
export function UserMenu({ user }: { user: MenuUser }) {
  const { logout, pending } = useLogout();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="press flex items-center gap-2 rounded-full border border-current/30 py-1.5 pl-1.5 pr-3 text-sm hover:border-current"
        aria-label="Account menu"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ochre text-white">
          <UserRound className="h-4 w-4" aria-hidden />
        </span>
        <span className="tracking-wide">Account</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="font-normal">
          <span className="block text-xs text-muted-foreground">Signed in as</span>
          <span className="block font-medium">+91 {user.phone}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/account"><Ticket aria-hidden /> My bookings</Link>
        </DropdownMenuItem>
        {user.role !== "CUSTOMER" && (
          <DropdownMenuItem asChild>
            <Link href="/admin"><LayoutDashboard aria-hidden /> Admin panel</Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={logout} disabled={pending}>
          <LogOut aria-hidden /> {pending ? "Signing out…" : "Log out"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Mobile menu: the same choices as plain links. */
export function MobileUserLinks({ user, onNavigate }: { user: MenuUser | null; onNavigate?: () => void }) {
  const { logout, pending } = useLogout();
  const cls = "border-b border-line py-4 font-serif text-3xl";
  if (!user)
    return (
      <LoginLink onClick={onNavigate} className={cls} />
    );
  return (
    <>
      <Link href="/account" onClick={onNavigate} className={cls}>My bookings</Link>
      {user.role !== "CUSTOMER" && (
        <Link href="/admin" onClick={onNavigate} className={cls}>Admin panel</Link>
      )}
      <button type="button" onClick={() => { onNavigate?.(); logout(); }} disabled={pending} className={`${cls} text-left`}>
        {pending ? "Signing out…" : "Log out"}
      </button>
    </>
  );
}
