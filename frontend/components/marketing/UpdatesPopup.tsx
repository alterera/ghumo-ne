"use client";

import { useState, useTransition } from "react";
import { BellRing, CheckCircle2, ShieldCheck } from "lucide-react";
import { subscribeAction } from "@/app/actions/subscribe";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/shadcn/dialog";

export function UpdatesPopup({ onClose }: { onClose: (subscribed: boolean) => void }) {
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    start(async () => {
      const res = await subscribeAction({ phone });
      if (!res.ok) return setError(res.error ?? "Please try again.");
      setDone(true);
    });
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose(done)}>
      <DialogContent className="overflow-hidden border-line bg-paper p-0 sm:max-w-md">
        <div className="bg-forest px-6 pb-6 pt-7 text-paper">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1f7a4d]">
            <BellRing className="h-5 w-5" aria-hidden />
          </span>
          <DialogHeader className="mt-4 text-left">
            <DialogTitle className="font-serif text-2xl font-normal text-paper">
              {done ? "You're on the list!" : "Get new trips on WhatsApp"}
            </DialogTitle>
            <DialogDescription className="text-paper/80">
              {done
                ? "We'll message you when new departures open or seats are running out."
                : "Be first to hear about new departures, festival trips and limited-seat offers in Northeast India & Bhutan."}
            </DialogDescription>
          </DialogHeader>
        </div>

        {done ? (
          <div className="flex items-center gap-3 px-6 pb-7 pt-2 text-sm">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-[#1f7a4d]" aria-hidden />
            <p>Saved. Reply <strong>STOP</strong> on WhatsApp anytime to unsubscribe.</p>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4 px-6 pb-7">
            <label htmlFor="updates-phone" className="block text-sm font-medium">
              WhatsApp number
            </label>
            <div className="flex gap-2">
              <span className="flex items-center rounded-sm border border-line bg-paper-2 px-3 text-sm">+91</span>
              <input
                id="updates-phone"
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="98765 43210"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                aria-invalid={!!error}
                aria-describedby="updates-consent"
                className="w-full rounded-sm border border-line bg-white/70 px-4 py-3 text-base focus:border-forest focus:outline-none focus:ring-2 focus:ring-ochre/40 aria-[invalid=true]:border-red-700"
              />
            </div>
            {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
            <button
              type="submit"
              disabled={pending || phone.length !== 10}
              className="press w-full rounded-full bg-[#1f7a4d] px-6 py-3 text-sm font-medium text-white hover:bg-[#186a40] disabled:pointer-events-none disabled:opacity-50"
            >
              {pending ? "Saving…" : "Send me updates on WhatsApp"}
            </button>
            <p id="updates-consent" className="flex gap-2 text-xs leading-relaxed text-stone">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden />
              <span>
                <strong className="text-ink">We do not spam.</strong> Only trip updates, at most a couple of messages a month.
                We never share your number. Reply STOP anytime to unsubscribe.
              </span>
            </p>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
