"use client";

import Link from "next/link";
import { createContext, use, useCallback, useMemo, useState } from "react";
import { BadgeCheck, MessageCircle, ShieldCheck, Ticket } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/shadcn/dialog";
import { Photo } from "@/components/ui/Photo";
import { LoginFlow } from "./LoginFlow";

type OpenOptions = {
  /** Page to load after signing in. Default: reload the current page. */
  next?: string;
  /** Short line under the heading, e.g. why we're asking ("Log in to book"). */
  reason?: string;
};

type LoginDialogApi = { openLogin: (options?: OpenOptions) => void };

// Outside the provider (e.g. a page without the site layout) fall back to the /login page.
const LoginDialogContext = createContext<LoginDialogApi>({
  openLogin: (o) => window.location.assign(o?.next ? `/login?next=${encodeURIComponent(o.next)}` : "/login"),
});

export function useLoginDialog() {
  return use(LoginDialogContext);
}

const perks = [
  { icon: MessageCircle, text: "One-time code on WhatsApp. No passwords." },
  { icon: Ticket, text: "See your bookings and seat holds in one place." },
  { icon: ShieldCheck, text: "Your number is only used for your trips." },
];

export function LoginDialogProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState<OpenOptions>({});

  const openLogin = useCallback((o: OpenOptions = {}) => {
    setOptions(o);
    setOpen(true);
  }, []);
  const api = useMemo(() => ({ openLogin }), [openLogin]);

  function onSuccess(redirectTo: string) {
    // Full page load so every server-rendered piece (header, account, prices held for
    // this user) re-renders from the new session cookies. A staff member who opened the
    // dialog without a destination lands where they were, not in the admin panel.
    if (options.next) window.location.assign(redirectTo);
    else window.location.reload();
  }

  return (
    <LoginDialogContext value={api}>
      {children}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto rounded-2xl border-0 p-0 sm:max-w-md lg:max-w-4xl lg:overflow-hidden">
          <div className="grid lg:grid-cols-2">
            <div className="relative hidden min-h-[520px] overflow-hidden bg-forest text-paper lg:block">
              <Photo src="tone:meghalaya" alt="" className="absolute inset-0 h-full w-full opacity-60" sizes="450px" />
              <div className="absolute inset-0 bg-gradient-to-t from-forest via-forest/70 to-forest/10" aria-hidden />
              <div className="relative flex h-full flex-col justify-between p-10">
                <p className="font-serif text-2xl">
                  Ghumo <span className="text-ochre">Northeast</span>
                </p>
                <div>
                  <p className="font-serif text-3xl leading-tight">Your seat in the hills is a code away.</p>
                  <ul className="mt-6 space-y-3.5">
                    {perks.map(({ icon: Icon, text }) => (
                      <li key={text} className="flex items-start gap-3 text-sm text-paper/85">
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-paper/15">
                          <Icon className="size-3.5" aria-hidden />
                        </span>
                        <span className="pt-1">{text}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-center p-6 sm:p-8 lg:p-10">
              <span className="mb-5 flex size-11 items-center justify-center rounded-full bg-[#1f7a4d]/10 text-[#1f7a4d]">
                <BadgeCheck className="size-5" aria-hidden />
              </span>
              <DialogTitle className="font-serif text-2xl leading-tight sm:text-3xl">Log in or sign up</DialogTitle>
              <DialogDescription className="mt-2 text-sm text-stone">
                {options.reason ?? "New here? Your account is created the first time you verify your number."}
              </DialogDescription>
              <div className="mt-7">
                {/* Remount on every open so a half-finished attempt never lingers. */}
                {open && <LoginFlow next={options.next ?? null} onSuccess={onSuccess} />}
              </div>
              <p className="mt-6 text-xs leading-relaxed text-stone">
                By continuing you agree to our{" "}
                <Link href="/terms" onClick={() => setOpen(false)} className="underline underline-offset-2 hover:text-ink">terms</Link> and{" "}
                <Link href="/privacy" onClick={() => setOpen(false)} className="underline underline-offset-2 hover:text-ink">privacy policy</Link>.
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </LoginDialogContext>
  );
}

/** A "Log in" link that opens the dialog (and still works as a link without JS or on middle-click). */
export function LoginLink({
  className,
  children = "Log in",
  next,
  onClick,
}: {
  className?: string;
  children?: React.ReactNode;
  next?: string;
  onClick?: () => void;
}) {
  const { openLogin } = useLoginDialog();
  return (
    <a
      href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"}
      className={className}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        onClick?.();
        openLogin({ next });
      }}
    >
      {children}
    </a>
  );
}
