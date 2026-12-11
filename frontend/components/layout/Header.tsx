"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { LoginLink as LoginDialogLink } from "@/components/auth/LoginDialog";
import { useSessionUser } from "./SessionProvider";
import { MobileUserLinks, UserMenu } from "./UserMenu";

const nav = [
  { href: "/trips", label: "Trips" },
  { href: "/destinations", label: "Destinations" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

function LoginLink() {
  return <LoginDialogLink className="text-sm font-medium tracking-wide hover:opacity-70" />;
}

function DesktopAuth() {
  const user = useSessionUser();
  return user ? <UserMenu user={user} /> : <LoginLink />;
}

function MobileAuth({ onNavigate }: { onNavigate: () => void }) {
  const user = useSessionUser();
  return <MobileUserLinks user={user} onNavigate={onNavigate} />;
}

export function Header() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const overHero = pathname === "/" && !scrolled && !open;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow,color] duration-300 ${
        overHero
          ? "bg-transparent text-paper"
          : "bg-paper/95 text-ink shadow-[0_1px_0_var(--line)] backdrop-blur"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 md:h-20 md:px-8">
        <Link
          href="/"
          onClick={() => setOpen(false)}
          className="font-serif text-xl font-semibold tracking-tight md:text-2xl"
        >
          Ghumo <span className={overHero ? "text-ochre" : "text-ochre-dark"}>Northeast</span>
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-9 md:flex">
          {nav.map((n) => {
            const active = pathname.startsWith(n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active ? "page" : undefined}
                className={`text-sm tracking-wide transition-opacity duration-200 hover:opacity-70 ${
                  active ? "underline decoration-ochre decoration-2 underline-offset-8" : ""
                }`}
              >
                {n.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <Suspense fallback={<LoginLink />}>
            <DesktopAuth />
          </Suspense>
          <ButtonLink href="/book" variant="primary" className="!py-2.5">
            Book a trip
          </ButtonLink>
        </div>

        <button
          type="button"
          className="press -mr-2 flex h-11 w-11 items-center justify-center md:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((v) => !v)}
        >
          <span className="relative block h-3.5 w-6">
            <span
              className={`absolute left-0 h-0.5 w-6 bg-current transition-transform duration-300 ${
                open ? "top-1.5 rotate-45" : "top-0"
              }`}
            />
            <span
              className={`absolute left-0 h-0.5 w-6 bg-current transition-transform duration-300 ${
                open ? "top-1.5 -rotate-45" : "top-3"
              }`}
            />
          </span>
        </button>
      </div>

      <div
        id="mobile-menu"
        hidden={!open}
        className="fixed inset-x-0 top-16 h-[calc(100dvh-4rem)] bg-paper text-ink md:hidden"
      >
        <nav aria-label="Mobile" className="flex flex-col gap-1 p-6">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              onClick={() => setOpen(false)}
              className="border-b border-line py-4 font-serif text-3xl"
            >
              {n.label}
            </Link>
          ))}
          <Suspense fallback={null}>
            <MobileAuth onNavigate={() => setOpen(false)} />
          </Suspense>
          <ButtonLink href="/book" onClick={() => setOpen(false)} className="mt-6">
            Book a trip
          </ButtonLink>
        </nav>
      </div>
    </header>
  );
}
