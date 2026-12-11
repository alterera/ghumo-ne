"use client";

import { useEffect, useRef, useState } from "react";
import { OTPInput, REGEXP_ONLY_DIGITS } from "input-otp";
import { ArrowLeft, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { requestOtpAction, verifyOtpAction } from "@/app/actions/auth";

/**
 * Phone → WhatsApp code → signed in. Used by the login dialog and the /login page.
 *
 * After a successful login the caller does a full page load (not a client refresh) so the
 * header, session context and every cached segment start again from the new cookies.
 */
export function LoginFlow({
  next,
  onSuccess,
}: {
  next: string | null;
  /** Called with the server-chosen destination. Default: hard navigation there. */
  onSuccess?: (redirectTo: string) => void;
}) {
  const [stage, setStage] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const phoneRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function sendCode(e?: React.FormEvent) {
    e?.preventDefault();
    if (busy || phone.length !== 10) return;
    setError("");
    setBusy(true);
    const res = await requestOtpAction(phone);
    setBusy(false);
    if (!res.ok) return setError(res.error ?? "Could not send code.");
    setStage("otp");
    setCode("");
    setCooldown(30);
    toast.success("Code sent on WhatsApp");
  }

  async function verify(value: string) {
    if (value.length < 6 || busy) return;
    setError("");
    setBusy(true);
    const res = await verifyOtpAction(phone, value, next);
    if (!res.ok) {
      setBusy(false);
      setCode("");
      return setError(res.error);
    }
    setDone(true);
    toast.success("You're signed in");
    if (onSuccess) onSuccess(res.redirectTo);
    else window.location.assign(res.redirectTo);
  }

  if (stage === "phone") {
    return (
      <form onSubmit={sendCode} className="space-y-5">
        <div>
          <label htmlFor="login-phone" className="mb-2 block text-sm font-medium">
            WhatsApp number
          </label>
          <div
            className={`flex h-12 items-center overflow-hidden rounded-lg border bg-white transition-shadow focus-within:border-forest focus-within:ring-2 focus-within:ring-ochre/40 ${
              error ? "border-red-700" : "border-line"
            }`}
          >
            <span className="flex h-full items-center border-r border-line bg-paper-2 px-3.5 text-sm font-medium text-stone">
              +91
            </span>
            <input
              ref={phoneRef}
              id="login-phone"
              className="h-full w-full bg-transparent px-3.5 text-base tracking-wide outline-none placeholder:text-stone/50"
              inputMode="numeric"
              type="tel"
              autoComplete="tel-national"
              autoFocus
              value={phone}
              onChange={(e) => {
                // Accept pasted numbers like "+91 98765-43210".
                const digits = e.target.value.replace(/\D/g, "");
                setPhone((digits.length > 10 ? digits.slice(-10) : digits).slice(0, 10));
                setError("");
              }}
              aria-invalid={!!error}
              aria-describedby="login-phone-help"
              placeholder="98765 43210"
            />
          </div>
          <p id="login-phone-help" role={error ? "alert" : undefined} className={`mt-2 text-xs ${error ? "text-red-700" : "text-stone"}`}>
            {error || "We'll send a 6-digit code to this number on WhatsApp."}
          </p>
        </div>
        <Button type="submit" disabled={busy || phone.length !== 10} className="h-12 w-full">
          {busy ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden /> Sending code…
            </>
          ) : (
            "Continue with WhatsApp"
          )}
        </Button>
      </form>
    );
  }

  return (
    <div className="space-y-5">
      <button
        type="button"
        className="inline-flex items-center gap-1.5 text-sm text-stone hover:text-ink"
        onClick={() => {
          setStage("phone");
          setError("");
          setTimeout(() => phoneRef.current?.focus(), 0);
        }}
      >
        <ArrowLeft className="size-4" aria-hidden /> Change number
      </button>
      <p className="text-sm text-stone">
        Enter the 6-digit code sent to <span className="font-medium text-ink">+91 {phone}</span>
      </p>
      <OTPInput
        maxLength={6}
        value={code}
        onChange={(v) => {
          setCode(v);
          if (error) setError("");
        }}
        onComplete={verify}
        pattern={REGEXP_ONLY_DIGITS}
        autoFocus
        autoComplete="one-time-code"
        disabled={busy || done}
        containerClassName="flex has-[:disabled]:opacity-60"
        aria-label="One-time code"
        render={({ slots }) => (
          <div className="grid w-full grid-cols-6 gap-2">
            {slots.map((s, i) => (
              <div
                key={i}
                className={`flex aspect-[5/6] max-h-14 items-center justify-center rounded-lg border bg-white text-xl font-semibold transition-colors duration-150 ${
                  s.isActive ? "border-forest ring-2 ring-ochre/40" : error ? "border-red-700" : "border-line"
                }`}
              >
                {s.char}
                {s.hasFakeCaret && <span className="h-6 w-px animate-pulse bg-ink" />}
              </div>
            ))}
          </div>
        )}
      />
      <div className="flex min-h-9 items-center justify-between gap-3">
        {busy || done ? (
          <p className="inline-flex items-center gap-2 text-sm text-stone" aria-live="polite">
            <Loader2 className="size-4 animate-spin" aria-hidden /> {done ? "Signing you in…" : "Verifying…"}
          </p>
        ) : error ? (
          <p role="alert" className="text-sm text-red-700">{error}</p>
        ) : (
          <p className="text-xs text-stone">The code verifies automatically.</p>
        )}
        <Button
          type="button"
          variant="ghost"
          className="!px-3 !py-2"
          disabled={cooldown > 0 || busy || done}
          onClick={() => sendCode()}
        >
          {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
        </Button>
      </div>
    </div>
  );
}
