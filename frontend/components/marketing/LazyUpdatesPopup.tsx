"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

// The dialog's code is downloaded only when it is about to be shown.
const UpdatesPopup = dynamic(() => import("./UpdatesPopup").then((m) => m.UpdatesPopup), { ssr: false });

export const POPUP_STORAGE_KEY = "gn_updates_popup";
const SNOOZE_DAYS = 14;
const DELAY_MS = 20_000;
const HIDDEN_ON = ["/book", "/login", "/account"];

function snoozed(): boolean {
  try {
    const raw = localStorage.getItem(POPUP_STORAGE_KEY);
    if (!raw) return false;
    const { until } = JSON.parse(raw) as { until: number };
    return Date.now() < until;
  } catch {
    return false;
  }
}

/** Remember the visitor's choice: subscribed = a year, dismissed = two weeks. */
export function snoozePopup(subscribed: boolean) {
  const days = subscribed ? 365 : SNOOZE_DAYS;
  try {
    localStorage.setItem(POPUP_STORAGE_KEY, JSON.stringify({ until: Date.now() + days * 86_400_000 }));
  } catch {
    // private mode: the pop-up may show again next visit
  }
}

/** Shows the WhatsApp-updates pop-up once, after 20 s or half a page of scrolling. */
export function LazyUpdatesPopup() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const blocked = HIDDEN_ON.some((p) => pathname.startsWith(p));

  useEffect(() => {
    if (blocked || open || snoozed()) return;
    const show = () => {
      if (!snoozed()) setOpen(true);
    };
    const timer = setTimeout(show, DELAY_MS);
    const onScroll = () => {
      const progress = window.scrollY / Math.max(1, document.body.scrollHeight - window.innerHeight);
      if (progress > 0.5) show();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
    };
  }, [blocked, open]);

  if (!open || blocked) return null;
  return (
    <UpdatesPopup
      onClose={(subscribed) => {
        snoozePopup(subscribed);
        setOpen(false);
      }}
    />
  );
}
