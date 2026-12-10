"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { OTPInput, REGEXP_ONLY_DIGITS } from "input-otp";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Field, inputClass } from "@/components/ui/Field";
import { requestOtpAction, verifyOtpAction } from "@/app/actions/auth";

export function LoginFlow({ next }: { next: string | null }) {
  const router = useRouter();
  const [stage, setStage] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function sendCode(e?: React.FormEvent) {
    e?.preventDefault();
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
    toast.success("You're signed in");
    // The session cookies were set by the Server Action; refresh so the header and
    // every cached segment re-render as signed in.
    router.replace(res.redirectTo);
    router.refresh();
  }

  if (stage === "phone") {
    return (
      <form onSubmit={sendCode} className="space-y-6">
        <Field label="WhatsApp number" htmlFor="login-phone" error={error} hint="We will send a 6-digit code on WhatsApp.">
          <div className="flex gap-2">
            <span className="flex items-center rounded-sm border border-line bg-paper-2 px-4 text-sm">+91</span>
            <input
              id="login-phone"
              className={inputClass}
              inputMode="numeric"
              autoComplete="tel-national"
              autoFocus
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
              aria-invalid={!!error}
              placeholder="98765 43210"
            />
          </div>
        </Field>
        <Button type="submit" disabled={busy || phone.length !== 10} className="w-full">
          {busy ? "Sending…" : "Send code"}
        </Button>
      </form>
    );
  }

  return (
    <div className="space-y-6">
      <p className="text-sm text-stone">
        Enter the 6-digit code sent to <span className="text-ink">+91 {phone}</span>.{" "}
        <button type="button" className="underline underline-offset-4" onClick={() => { setStage("phone"); setError(""); }}>
          Change number
        </button>
      </p>
      <OTPInput
        maxLength={6}
        value={code}
        onChange={setCode}
        onComplete={verify}
        pattern={REGEXP_ONLY_DIGITS}
        autoFocus
        disabled={busy}
        containerClassName="flex gap-2 has-[:disabled]:opacity-60"
        aria-label="One-time code"
        render={({ slots }) => (
          <div className="flex gap-2">
            {slots.map((s, i) => (
              <div
                key={i}
                className={`flex h-14 w-12 items-center justify-center rounded-sm border bg-white/60 font-serif text-2xl transition-colors duration-150 ${
                  s.isActive ? "border-forest ring-2 ring-ochre/40" : "border-line"
                }`}
              >
                {s.char}
                {s.hasFakeCaret && <span className="h-6 w-px animate-pulse bg-ink" />}
              </div>
            ))}
          </div>
        )}
      />
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <Button variant="ghost" disabled={cooldown > 0 || busy} onClick={() => sendCode()}>
        {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
      </Button>
    </div>
  );
}
