"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { OTPInput, REGEXP_ONLY_DIGITS } from "input-otp";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Field, inputClass } from "@/components/ui/Field";
import { bookingSchema, type Trip } from "@/lib/types";
import { formatDate, formatPrice } from "@/lib/format";
import { bookingMessage, whatsappLink } from "@/lib/whatsapp";
import { requestOtpAction, verifyOtpAction } from "@/app/actions/auth";
import { createBookingAction } from "@/app/actions/bookings";

const steps = ["Trip & date", "Travellers", "Your details", "Review"];

type Errors = Partial<Record<"name" | "phone" | "email", string>>;

type Placed = { reference: string; totalAmountPaise: number; holdExpiresAt: string | null };

export function BookingWizard({
  trips,
  initialTrip,
  initialDeparture,
  verifiedPhone,
}: {
  trips: Trip[];
  initialTrip?: string;
  initialDeparture?: string;
  /** 10-digit number of the signed-in visitor, if any. */
  verifiedPhone?: string;
}) {
  const reduce = useReducedMotion();
  const router = useRouter();
  const [step, setStep] = useState(initialTrip ? (initialDeparture ? 1 : 0) : 0);
  const [dir, setDir] = useState(1);
  const [placed, setPlaced] = useState<Placed | null>(null);
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [verified, setVerified] = useState(Boolean(verifiedPhone));
  const [otpSent, setOtpSent] = useState(false);
  const [code, setCode] = useState("");
  const [otpError, setOtpError] = useState("");
  const [cooldown, setCooldown] = useState(0);

  const [tripSlug, setTripSlug] = useState(initialTrip && trips.some((t) => t.slug === initialTrip) ? initialTrip : "");
  const [departureId, setDepartureId] = useState(initialDeparture ?? "");
  const [travellers, setTravellers] = useState(2);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState(verifiedPhone ?? "");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<Errors>({});

  const trip = useMemo(() => trips.find((t) => t.slug === tripSlug), [trips, tripSlug]);
  const departure = trip?.departures.find((d) => d.id === departureId);
  const unit = departure?.price ?? trip?.price ?? 0;
  const maxSeats = Math.min(12, departure?.seatsLeft ?? 12);

  function go(next: number) {
    setDir(next > step ? 1 : -1);
    setStep(next);
  }

  function validateDetails() {
    const parsed = bookingSchema.safeParse({
      tripSlug,
      departureId,
      travellers,
      name,
      phone,
      email,
      notes,
    });
    if (parsed.success) {
      setErrors({});
      return true;
    }
    const e: Errors = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof Errors;
      if (key === "name" || key === "phone" || key === "email") e[key] ??= issue.message;
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function sendCode() {
    setOtpError("");
    setBusy(true);
    const res = await requestOtpAction(phone);
    setBusy(false);
    if (!res.ok) return setOtpError(res.error ?? "Could not send the code.");
    setOtpSent(true);
    setCode("");
    setCooldown(30);
    toast.success("Code sent on WhatsApp");
  }

  async function verifyCode(value: string) {
    if (value.length < 6 || busy) return;
    setOtpError("");
    setBusy(true);
    const res = await verifyOtpAction(phone, value);
    setBusy(false);
    if (!res.ok) {
      setCode("");
      return setOtpError(res.error ?? "Verification failed.");
    }
    setVerified(true);
    setOtpSent(false);
    router.refresh();
    go(3);
  }

  async function next() {
    if (step === 0 && (!trip || !departure)) return;
    if (step === 2) {
      if (!validateDetails()) return;
      if (!verified) return sendCode();
    }
    go(step + 1);
  }

  async function submit() {
    if (!trip || !departure) return;
    setSubmitError("");
    setBusy(true);
    const res = await createBookingAction({
      tripSlug: trip.slug,
      departureId: departure.id,
      travellers,
      name,
      email,
      notes,
    });
    setBusy(false);
    if (res.ok) {
      setPlaced({ reference: res.reference, totalAmountPaise: res.totalAmountPaise, holdExpiresAt: res.holdExpiresAt });
      router.refresh();
      return;
    }
    if (res.needsLogin) {
      setVerified(false);
      go(2);
    }
    setSubmitError(res.error);
  }

  if (placed && trip && departure) {
    const link = whatsappLink(
      `${bookingMessage({
        trip: trip.title,
        date: formatDate(departure.date),
        travellers,
        name,
        phone,
      })} Booking ref: ${placed.reference}.`,
    );
    return (
      <div className="rounded-sm border border-line bg-paper-2 p-8 md:p-12" role="status">
        <p className="text-xs uppercase tracking-[0.3em] text-moss">Seats held · Ref {placed.reference}</p>
        <h2 className="mt-3 font-serif text-4xl md:text-5xl">Thank you, {name.split(" ")[0]}.</h2>
        <p className="mt-4 max-w-lg text-stone">
          We are holding {travellers} {travellers === 1 ? "seat" : "seats"} on{" "}
          <strong className="text-ink">{trip.title}</strong> ({formatDate(departure.date)}) for you
          {placed.holdExpiresAt ? ` until ${new Date(placed.holdExpiresAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}` : ""}.
          Total: <strong className="text-ink">{formatPrice(placed.totalAmountPaise / 100)}</strong>. Message us on
          WhatsApp to get payment details and confirm your booking.
        </p>
        <div className="mt-8 flex flex-wrap gap-4">
          <a
            href={link}
            target="_blank"
            rel="noopener noreferrer"
            className="press inline-flex items-center rounded-full bg-[#1f7a4d] px-6 py-3 text-sm font-medium text-white hover:bg-[#186a40]"
          >
            Confirm on WhatsApp
          </a>
          <Button variant="outline" onClick={() => router.push("/account")}>View my bookings</Button>
        </div>
      </div>
    );
  }

  const slide = reduce ? 0 : 28;

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_340px]">
      <div>
        <ol className="mb-10 flex gap-2" aria-label="Booking progress">
          {steps.map((s, i) => (
            <li key={s} className="flex-1" aria-current={i === step ? "step" : undefined}>
              <div className={`h-1 rounded-full transition-colors duration-300 ${i <= step ? "bg-ochre" : "bg-line"}`} />
              <p className={`mt-2 hidden text-xs sm:block ${i === step ? "text-ink" : "text-stone"}`}>{s}</p>
            </li>
          ))}
        </ol>

        <div className="relative min-h-[360px]">
          <AnimatePresence mode="popLayout" custom={dir} initial={false}>
            <motion.div
              key={step}
              custom={dir}
              initial={{ opacity: 0, x: dir * slide }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -dir * slide * 0.5, transition: { duration: 0.12 } }}
              transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
            >
              {step === 0 && (
                <fieldset className="space-y-6">
                  <legend className="font-serif text-3xl">Choose your trip and date</legend>
                  <Field label="Trip" htmlFor="trip">
                    <select
                      id="trip"
                      className={inputClass}
                      value={tripSlug}
                      onChange={(e) => {
                        setTripSlug(e.target.value);
                        setDepartureId("");
                      }}
                    >
                      <option value="">Select a trip</option>
                      {trips.map((t) => (
                        <option key={t.slug} value={t.slug}>{t.title}</option>
                      ))}
                    </select>
                  </Field>
                  {trip && (
                    <div role="radiogroup" aria-label="Departure date" className="grid gap-3 sm:grid-cols-2">
                      {trip.departures.map((d) => {
                        const soldOut = d.seatsLeft === 0;
                        const active = d.id === departureId;
                        return (
                          <button
                            key={d.id}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            disabled={soldOut}
                            onClick={() => setDepartureId(d.id)}
                            className={`press rounded-sm border p-4 text-left disabled:opacity-40 ${
                              active ? "border-forest bg-forest text-paper" : "border-line hover:border-ink"
                            }`}
                          >
                            <span className="block font-medium">{formatDate(d.date)}</span>
                            <span className={`text-sm ${active ? "text-paper/80" : "text-stone"}`}>
                              {soldOut ? "Sold out" : `${d.seatsLeft} seats left`}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </fieldset>
              )}

              {step === 1 && (
                <fieldset className="space-y-6">
                  <legend className="font-serif text-3xl">Who is travelling?</legend>
                  <div className="flex items-center gap-6">
                    <button
                      type="button"
                      aria-label="Fewer travellers"
                      className="press h-12 w-12 rounded-full border border-line text-2xl hover:border-ink disabled:opacity-40"
                      disabled={travellers <= 1}
                      onClick={() => setTravellers((n) => n - 1)}
                    >
                      −
                    </button>
                    <output className="w-12 text-center font-serif text-5xl" aria-live="polite">{travellers}</output>
                    <button
                      type="button"
                      aria-label="More travellers"
                      className="press h-12 w-12 rounded-full border border-line text-2xl hover:border-ink disabled:opacity-40"
                      disabled={travellers >= maxSeats}
                      onClick={() => setTravellers((n) => n + 1)}
                    >
                      +
                    </button>
                  </div>
                  <p className="text-sm text-stone">
                    Up to {maxSeats} on one booking. For larger groups, <a href="/contact" className="underline">contact us</a>.
                  </p>
                </fieldset>
              )}

              {step === 2 && (
                <fieldset className="space-y-5">
                  <legend className="mb-2 font-serif text-3xl">Your details</legend>
                  <Field label="Full name" htmlFor="b-name" error={errors.name}>
                    <input id="b-name" className={inputClass} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" aria-invalid={!!errors.name} />
                  </Field>
                  <Field
                    label="WhatsApp number"
                    htmlFor="b-phone"
                    error={errors.phone}
                    hint={verified ? "Verified ✓" : "We will send a 6-digit code on WhatsApp to verify it."}
                  >
                    <input id="b-phone" className={inputClass} value={phone} readOnly={verified || otpSent} onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))} inputMode="numeric" autoComplete="tel-national" aria-invalid={!!errors.phone} />
                  </Field>
                  {otpSent && !verified && (
                    <div className="space-y-3 rounded-sm border border-line bg-paper-2 p-4">
                      <p className="text-sm">
                        Enter the code sent to <span className="font-medium">+91 {phone}</span>.{" "}
                        <button type="button" className="underline underline-offset-4" onClick={() => { setOtpSent(false); setOtpError(""); }}>
                          Change number
                        </button>
                      </p>
                      <OTPInput
                        maxLength={6}
                        value={code}
                        onChange={setCode}
                        onComplete={verifyCode}
                        pattern={REGEXP_ONLY_DIGITS}
                        autoFocus
                        disabled={busy}
                        aria-label="One-time code"
                        render={({ slots }) => (
                          <div className="flex gap-2">
                            {slots.map((slot, i) => (
                              <div key={i} className={`flex h-12 w-10 items-center justify-center rounded-sm border bg-white/60 font-serif text-xl ${slot.isActive ? "border-forest ring-2 ring-ochre/40" : "border-line"}`}>
                                {slot.char}
                              </div>
                            ))}
                          </div>
                        )}
                      />
                      {otpError && <p role="alert" className="text-sm text-red-700">{otpError}</p>}
                      <Button type="button" variant="ghost" disabled={cooldown > 0 || busy} onClick={sendCode}>
                        {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
                      </Button>
                    </div>
                  )}
                  {!otpSent && otpError && <p role="alert" className="text-sm text-red-700">{otpError}</p>}
                  <Field label="Email (optional)" htmlFor="b-email" error={errors.email}>
                    <input id="b-email" type="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" aria-invalid={!!errors.email} />
                  </Field>
                  <Field label="Anything we should know? (optional)" htmlFor="b-notes">
                    <textarea id="b-notes" rows={3} className={inputClass} value={notes} onChange={(e) => setNotes(e.target.value)} />
                  </Field>
                </fieldset>
              )}

              {step === 3 && trip && departure && (
                <div className="space-y-6">
                  <h2 className="font-serif text-3xl">Review your request</h2>
                  <dl className="divide-y divide-line border-y border-line text-sm">
                    {[
                      ["Trip", trip.title],
                      ["Departure", formatDate(departure.date)],
                      ["Travellers", String(travellers)],
                      ["Name", name],
                      ["WhatsApp", `+91 ${phone}`],
                      ...(email ? [["Email", email]] : []),
                    ].map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-6 py-3">
                        <dt className="text-stone">{k}</dt>
                        <dd className="text-right font-medium">{v}</dd>
                      </div>
                    ))}
                  </dl>
                  <p className="text-sm text-stone">
                    No payment is taken now. Your seats are held while we share payment details on WhatsApp.
                  </p>
                  {submitError && <p role="alert" className="text-sm text-red-700">{submitError}</p>}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="mt-10 flex items-center justify-between">
          <Button variant="ghost" onClick={() => go(step - 1)} disabled={step === 0}>Back</Button>
          {step < 3 ? (
            <Button onClick={next} disabled={busy || (step === 0 && (!trip || !departure)) || (step === 2 && otpSent && !verified)}>
              {step === 2 && !verified ? (busy ? "Sending code…" : "Verify number") : "Continue"}
            </Button>
          ) : (
            <Button onClick={submit} disabled={busy}>{busy ? "Booking…" : "Hold my seats"}</Button>
          )}
        </div>
      </div>

      <aside className="h-fit rounded-sm border border-line bg-paper-2 p-6 lg:sticky lg:top-28" aria-label="Summary">
        <h2 className="text-xs uppercase tracking-[0.2em] text-stone">Summary</h2>
        {trip ? (
          <>
            <p className="mt-3 font-serif text-2xl">{trip.title}</p>
            {departure && <p className="mt-1 text-sm text-stone">{formatDate(departure.date)}</p>}
            <p className="mt-6 flex justify-between text-sm">
              <span>{formatPrice(unit)} × {travellers}</span>
              <span className="font-semibold">{formatPrice(unit * travellers)}</span>
            </p>
            <p className="mt-2 text-xs text-stone">
              Questions first? <Link href="/contact" className="underline">Talk to us</Link>.
            </p>
          </>
        ) : (
          <p className="mt-3 text-sm text-stone">Pick a trip to see your summary.</p>
        )}
      </aside>
    </div>
  );
}
