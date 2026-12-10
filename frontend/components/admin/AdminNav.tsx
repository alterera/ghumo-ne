"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";
import {
  BellRing,
  CalendarCheck,
  Compass,
  LayoutDashboard,
  Map,
  Menu,
  MessageSquareText,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/shadcn/sheet";

export const adminNav = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/bookings", label: "Bookings", icon: CalendarCheck },
  { href: "/admin/trips", label: "Trips", icon: Compass },
  { href: "/admin/destinations", label: "Destinations", icon: Map },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/subscribers", label: "WhatsApp list", icon: BellRing },
  { href: "/admin/enquiries", label: "Enquiries", icon: MessageSquareText },
] as const;

function Links({ pathname, onNavigate }: { pathname: string | null; onNavigate?: () => void }) {
  return (
    <nav aria-label="Admin" className="flex flex-col gap-1">
      {adminNav.map(({ href, label, icon: Icon }) => {
        const active = pathname !== null && (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
              active ? "bg-paper/15 text-paper" : "text-paper/70 hover:bg-paper/10 hover:text-paper",
            )}
          >
            <Icon className="h-4 w-4" aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

function ActiveLinks({ onNavigate }: { onNavigate?: () => void }) {
  return <Links pathname={usePathname()} onNavigate={onNavigate} />;
}

/** The links render immediately; the "current page" highlight fills in at runtime. */
function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Suspense fallback={<Links pathname={null} onNavigate={onNavigate} />}>
      <ActiveLinks onNavigate={onNavigate} />
    </Suspense>
  );
}

export function AdminSidebar() {
  return (
    <aside className="sticky top-0 hidden h-screen flex-col bg-forest p-5 text-paper md:flex">
      <Link href="/admin" className="mb-8 px-3 font-serif text-xl font-semibold">
        Ghumo <span className="text-ochre">Admin</span>
      </Link>
      <NavLinks />
      <Link href="/" className="mt-auto px-3 text-sm text-paper/60 hover:text-paper">
        ← View website
      </Link>
    </aside>
  );
}

export function AdminMobileNav() {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger className="press -ml-2 flex h-10 w-10 items-center justify-center rounded-md md:hidden" aria-label="Open menu">
        <Menu className="h-5 w-5" />
      </SheetTrigger>
      <SheetContent side="left" className="w-72 border-none bg-forest p-5 text-paper">
        <SheetHeader className="mb-4 p-0">
          <SheetTitle className="px-3 font-serif text-xl text-paper">
            Ghumo <span className="text-ochre">Admin</span>
          </SheetTitle>
        </SheetHeader>
        <NavLinks onNavigate={() => setOpen(false)} />
        <Link href="/" className="mt-auto px-3 text-sm text-paper/60 hover:text-paper">← View website</Link>
      </SheetContent>
    </Sheet>
  );
}
