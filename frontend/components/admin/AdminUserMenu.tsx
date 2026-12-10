"use client";

import Link from "next/link";
import { Globe, LogOut, UserRound } from "lucide-react";
import { useLogout } from "@/components/layout/UserMenu";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/shadcn/dropdown-menu";

export function AdminUserMenu({ phone, role }: { phone: string; role: string }) {
  const { logout, pending } = useLogout();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="press flex items-center gap-2 rounded-full border bg-card py-1 pl-1 pr-3 text-sm">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-forest text-paper">
          <UserRound className="h-4 w-4" aria-hidden />
        </span>
        <span className="hidden sm:inline">+91 {phone}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="font-normal">
          <span className="block font-medium">+91 {phone}</span>
          <span className="block text-xs capitalize text-muted-foreground">{role.toLowerCase()}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/"><Globe aria-hidden /> View website</Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={logout} disabled={pending}>
          <LogOut aria-hidden /> {pending ? "Signing out…" : "Log out"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
