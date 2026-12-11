"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { OTPInput, REGEXP_ONLY_DIGITS } from "input-otp";
import {
  BadgeCheck,
  CalendarDays,
  Check,
  CircleCheckBig,
  CreditCard,
  HandCoins,
  Loader2,
  Minus,
  Plus,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Field, inputClass } from "@/components/ui/Field";
import { Photo } from "@/components/ui/Photo";
import { Badge } from "@/components/shadcn/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/shadcn/card";
import { Separator } from "@/components/shadcn/separator";
import { bookingSchema, type Trip } from "@/lib/types";
import { formatDate, formatDuration, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { bookingMessage, whatsappLink } from "@/lib/whatsapp";
import { requestOtpAction, verifyOtpAction } from "@/app/actions/auth";
import { createBookingAction } from "@/app/actions/bookings";

const steps = ["Trip & date", "Travellers", "Your details", "Payment"];

/** Booking amount per traveller (rupees), adjusted against the final amount. */
const DEPOSIT_PER_TRAVELLER = 1000;

type PaymentOption = "deposit" | "full" | "offline";

const paymentOptions: {
  id: PaymentOption;
  title: string;
  icon: typeof Wallet;
  /** Online payment is not set up yet: shown, but cannot be picked. */
  available: boolean;
}[] = [
  { id: "deposit", title: "Pay booking amount", icon: Wallet, available: false },
  { id: "full", title: "Pay full amount", icon: CreditCard, available: false },
  { id: "offline", title: "Pay offline", icon: HandCoins, available: true },
];

type Errors = Partial<Record<"name" | "phone" | "email" | "companions", string>>;

type Placed = { reference: string; totalAmountPaise: number; holdExpiresAt: string | null };

function formatHold(iso: string) {
  return new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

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

  const startTrip = trips.find((t) => t.slug === initialTrip);
  const startDeparture = startTrip?.departures.find((d) => d.id === initialDeparture && d.seatsLeft > 0);

  // Coming from a trip's "Book" button (trip and an open date chosen): start at travellers.
  const [step, setStep] = useState(startDeparture ? 1 : 0);
  const [dir, setDir] = useState(1);
  const [placed, setPlaced] = useState<Placed | null>(null);
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [verified, setVerified] = useState(Boolean(verifiedPhone));
  const [otpSent, setOtpSent] = useState(false);
  const [code, setCode] = useState("");
  const [otpError, setOtpError] = useState("");
  const [cooldown, setCooldown] = useState(0);

  const [tripSlug, setTripSlug] = useState(startTrip?.slug ?? "");
  const [departureId, setDepartureId] = useState(startDeparture?.id ?? "");
  const [travellers, setTravellers] = useState(1);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState(verifiedPhone ?? "");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [companions, setCompanions] = useState<string[]>([]);
  const [payment, setPayment] = useState<PaymentOption>("offline");
  const [errors, setErrors] = useState<Errors>({});

  const trip = useMemo(() => trips.find((t) => t.slug === tripSlug), [trips, tripSlug]);
  const departure = trip?.departures.find((d) => d.id === departureId);
  const unit = departure?.price ?? trip?.price ?? 0;
  const total = unit * travellers;
  const deposit = Math.min(total, DEPOSIT_PER_TRAVELLER * travellers);
  const maxSeats = Math.max(1, Math.min(12, departure?.seatsLeft ?? 12));

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  function go(next: number) {
    setDir(next > step ? 1 : -1);
    setStep(next);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  }

  function validateDetails() {
    const parsed = bookingSchema.safeParse({ tripSlug, departureId, travellers, name, phone, email, notes });
    const e: Errors = {};
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof Errors;
        if (key === "name" || key === "phone" || key === "email") e[key] ??= issue.message;
      }
    }
    if (companions.slice(0, travellers - 1).some((c) => c.trim().length === 1)) {
      e.companions = "Names need at least 2 letters (or leave them blank).";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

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
    const res = await verifyOtpAction(phone, value, null);
    setBusy(false);
    if (!res.ok) {
      setCode("");
      return setOtpError(res.error);
    }
    setVerified(true);
    setOtpSent(false);
    // Soft refresh keeps the wizard's state while the header picks up the new session.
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
    const option = paymentOptions.find((o) => o.id === payment);
    if (!option?.available) return setSubmitError("Online payment is not available yet. Please choose Pay offline.");
    setSubmitError("");
    setBusy(true);
    const res = await createBookingAction({
      tripSlug: trip.slug,
      departureId: departure.id,
      travellers,
      name,
      email,
      notes,
      companions: companions.slice(0, travellers - 1).map((c) => c.trim()).filter(Boolean),
    });
    setBusy(false);
    if (res.ok) {
      setPlaced({ reference: res.reference, totalAmountPaise: res.totalAmountPaise, holdExpiresAt: res.holdExpiresAt });
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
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
      `${bookingMessage({ trip: trip.title, date: formatDate(departure.date), travellers, name, phone })} Booking ref: ${placed.reference}. I'll pay offline.`,
    );
    return (
      <Card className="mx-auto max-w-2xl gap-0 rounded-2xl py-0 text-center" role="status">
        <CardContent className="px-6 py-10 md:px-12 md:py-14">
          <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-[#1f7a4d]/10 text-[#1f7a4d]">
            <CircleCheckBig className="size-7" aria-hidden />
          </span>
          <Badge variant="outline" className="mt-6 border-line bg-paper-2 font-mono">Ref {placed.reference}</Badge>
          <h2 className="mt-4 font-serif text-3xl md:text-4xl">Thank you, {name.split(" ")[0]}!</h2>
          <p className="mx-auto mt-4 max-w-md text-stone">
            We&apos;re holding {travellers} {travellers === 1 ? "seat" : "seats"} on{" "}
            <strong className="text-ink">{trip.title}</strong> ({formatDate(departure.date)})
            {placed.holdExpiresAt ? <> until <strong className="text-ink">{formatHold(placed.holdExpiresAt)}</strong></> : null}.
          </p>
          <div className="mx-auto mt-8 max-w-sm rounded-xl bg-paper-2 p-5 text-left text-sm">
            <p className="flex justify-between">
              <span className="text-stone">Total</span>
              <span className="font-semibold">{formatPrice(placed.totalAmountPaise / 100)}</span>
            </p>
            <p className="mt-2 flex justify-between">
              <span className="text-stone">Payment</span>
              <span className="font-medium">Offline</span>
            </p>
            <p className="mt-3 text-xs leading-relaxed text-stone">
              Message us on WhatsApp for payment details. Your seats are confirmed once payment reaches us; unpaid holds
              are released when they expire.
            </p>
          </div>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <a
              href={link}
              target="_blank"
              rel="noopener noreferrer"
              className="press inline-flex items-center justify-center rounded-full bg-[#1f7a4d] px-6 py-3 text-sm font-medium text-white hover:bg-[#186a40]"
            >
              Get payment details on WhatsApp
            </a>
            <Button variant="outline" onClick={() => router.push("/account")}>View my bookings</Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const slide = reduce ? 0 : 28;
  const canContinue = step === 0 ? Boolean(trip && departure) : true;

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px] lg:gap-10">
      <div className="min-w-0">
        <ol className="mb-8 grid grid-cols-4 gap-2" aria-label="Booking progress">
          {steps.map((s, i) => {
            const done = i < step;
            const current = i === step;
            return (
              <li key={s} aria-current={current ? "step" : undefined}>
                <div className={cn("h-1.5 rounded-full transition-colors duration-300", i <= step ? "bg-ochre" : "bg-line")} />
                <p className={cn("mt-2 hidden items-center gap-1 text-xs sm:flex", current ? "font-semibold text-ink" : "text-stone")}>
                  {done && <Check className="size-3.5 text-moss" aria-hidden />}
                  {s}
                </p>
              </li>
            );
          })}
        </ol>
        <p className="mb-6 text-xs font-medium uppercase tracking-[0.2em] text-stone sm:hidden">
          Step {step + 1} of {steps.length} · {steps[step]}
        </p>

        <Card className="gap-0 rounded-2xl py-0 shadow-none">
          <CardContent className="relative min-h-[340px] overflow-hidden p-5 sm:p-8">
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
                    <legend className="font-serif text-2xl md:text-3xl">Choose your trip and date</legend>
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
                      <div>
                        <p className="mb-3 text-sm font-medium">Departure date</p>
                        {trip.departures.length === 0 ? (
                          <p className="text-sm text-stone">
                            No dates open right now. <Link href="/contact" className="underline">Ask us</Link> about the next one.
                          </p>
                        ) : (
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
                                  onClick={() => {
                                    setDepartureId(d.id);
                                    // Keep the count within what this date can take.
                                    setTravellers((n) => Math.max(1, Math.min(n, 12, d.seatsLeft)));
                                  }}
                                  className={cn(
                                    "press flex items-center justify-between gap-3 rounded-xl border p-4 text-left disabled:opacity-40",
                                    active ? "border-forest bg-forest text-paper" : "border-line bg-white hover:border-ink",
                                  )}
                                >
                                  <span>
                                    <span className="block font-semibold">{formatDate(d.date)}</span>
                                    <span className={cn("text-sm", active ? "text-paper/80" : d.seatsLeft <= 6 ? "text-ochre-dark" : "text-stone")}>
                                      {soldOut ? "Sold out" : `${d.seatsLeft} seats left`}
                                    </span>
                                  </span>
                                  {d.price && d.price !== trip.price && (
                                    <span className="text-sm font-medium">{formatPrice(d.price)}</span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </fieldset>
                )}

                {step === 1 && (
                  <fieldset className="space-y-8">
                    <legend className="font-serif text-2xl md:text-3xl">How many travellers?</legend>
                    <div className="flex items-center justify-between gap-6 rounded-xl border border-line bg-white p-5">
                      <div className="flex items-center gap-3">
                        <span className="flex size-11 items-center justify-center rounded-full bg-paper-2 text-moss">
                          <Users className="size-5" aria-hidden />
                        </span>
                        <div>
                          <p className="font-semibold">Travellers</p>
                          <p className="text-sm text-stone">{formatPrice(unit)} per person</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <button
                          type="button"
                          aria-label="Fewer travellers"
                          className="press flex size-11 items-center justify-center rounded-full border border-line hover:border-ink disabled:opacity-40"
                          disabled={travellers <= 1}
                          onClick={() => setTravellers((n) => n - 1)}
                        >
                          <Minus className="size-4" aria-hidden />
                        </button>
                        <output className="w-8 text-center text-3xl font-semibold tabular-nums" aria-live="polite">
                          {travellers}
                        </output>
                        <button
                          type="button"
                          aria-label="More travellers"
                          className="press flex size-11 items-center justify-center rounded-full border border-line hover:border-ink disabled:opacity-40"
                          disabled={travellers >= maxSeats}
                          onClick={() => setTravellers((n) => n + 1)}
                        >
                          <Plus className="size-4" aria-hidden />
                        </button>
                      </div>
                    </div>
                    <p className="text-sm text-stone">
                      Up to {maxSeats} on one booking
                      {departure && departure.seatsLeft < 12 ? ` (${departure.seatsLeft} seats left on this date)` : ""}. For
                      larger groups, <Link href="/contact" className="underline">contact us</Link>.
                    </p>
                  </fieldset>
                )}

                {step === 2 && (
                  <fieldset className="space-y-5">
                    <legend className="mb-2 font-serif text-2xl md:text-3xl">Your details</legend>
                    <div className="grid gap-5 sm:grid-cols-2">
                      <Field label="Full name" htmlFor="b-name" error={errors.name}>
                        <input id="b-name" className={inputClass} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" aria-invalid={!!errors.name} />
                      </Field>
                      <Field label="Email (optional)" htmlFor="b-email" error={errors.email}>
                        <input id="b-email" type="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" aria-invalid={!!errors.email} />
                      </Field>
                    </div>
                    <Field
                      label="WhatsApp number"
                      htmlFor="b-phone"
                      error={errors.phone}
                      hint={verified ? undefined : "We will send a 6-digit code on WhatsApp to verify it."}
                    >
                      <div className="relative">
                        <input
                          id="b-phone"
                          className={cn(inputClass, verified && "pr-28")}
                          value={phone}
                          readOnly={verified || otpSent}
                          onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                          inputMode="numeric"
                          autoComplete="tel-national"
                          aria-invalid={!!errors.phone}
                        />
                        {verified && (
                          <span className="absolute right-3 top-1/2 inline-flex -translate-y-1/2 items-center gap-1 text-xs font-medium text-[#1f7a4d]">
                            <BadgeCheck className="size-4" aria-hidden /> Verified
                          </span>
                        )}
                      </div>
                    </Field>
                    {otpSent && !verified && (
                      <div className="space-y-3 rounded-xl border border-line bg-paper-2 p-4">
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
                          autoComplete="one-time-code"
                          disabled={busy}
                          aria-label="One-time code"
                          render={({ slots }) => (
                            <div className="flex gap-2">
                              {slots.map((slot, i) => (
                                <div key={i} className={cn("flex h-12 w-10 items-center justify-center rounded-lg border bg-white text-xl font-semibold", slot.isActive ? "border-forest ring-2 ring-ochre/40" : "border-line")}>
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

                    {travellers > 1 && (
                      <div>
                        <p className="mb-1 text-sm font-medium">Other travellers (optional)</p>
                        <p className="mb-3 text-xs text-stone">You can also share these later on WhatsApp.</p>
                        <div className="grid gap-3 sm:grid-cols-2">
                          {Array.from({ length: travellers - 1 }, (_, i) => (
                            <input
                              key={i}
                              className={inputClass}
                              placeholder={`Traveller ${i + 2} full name`}
                              aria-label={`Traveller ${i + 2} full name`}
                              value={companions[i] ?? ""}
                              onChange={(e) =>
                                setCompanions((list) => {
                                  const copy = [...list];
                                  copy[i] = e.target.value;
                                  return copy;
                                })
                              }
                            />
                          ))}
                        </div>
                        {errors.companions && <p role="alert" className="mt-1.5 text-xs text-red-700">{errors.companions}</p>}
                      </div>
                    )}

                    <Field label="Anything we should know? (optional)" htmlFor="b-notes">
                      <textarea id="b-notes" rows={3} className={inputClass} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Dietary needs, pickup point, celebrations…" />
                    </Field>
                  </fieldset>
                )}

                {step === 3 && trip && departure && (
                  <fieldset className="space-y-6">
                    <legend className="font-serif text-2xl md:text-3xl">How would you like to pay?</legend>
                    <div role="radiogroup" aria-label="Payment option" className="space-y-3">
                      {paymentOptions.map((o) => {
                        const active = payment === o.id;
                        const Icon = o.icon;
                        const amount = o.id === "deposit" ? deposit : o.id === "full" ? total : 0;
                        return (
                          <button
                            key={o.id}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            aria-disabled={!o.available}
                            disabled={!o.available}
                            onClick={() => setPayment(o.id)}
                            className={cn(
                              "flex w-full items-start gap-4 rounded-xl border p-4 text-left transition-colors sm:p-5",
                              active ? "border-forest bg-forest/[0.04] ring-1 ring-forest" : "border-line bg-white",
                              o.available ? "press hover:border-ink" : "cursor-not-allowed opacity-60",
                            )}
                          >
                            <span className={cn("mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-full", active ? "bg-forest text-paper" : "bg-paper-2 text-moss")}>
                              <Icon className="size-5" aria-hidden />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold">{o.title}</span>
                                {!o.available && <Badge variant="secondary" className="border-line">Coming soon</Badge>}
                                {o.id === "offline" && <Badge variant="outline" className="border-ochre/40 text-ochre-dark">Seat not assured</Badge>}
                              </span>
                              <span className="mt-1 block text-sm leading-relaxed text-stone">
                                {o.id === "deposit" && (
                                  <>Secure your seats with {formatPrice(DEPOSIT_PER_TRAVELLER)} per traveller now. It is adjusted against the final amount.</>
                                )}
                                {o.id === "full" && <>Pay the full trip cost now and you&apos;re all set.</>}
                                {o.id === "offline" && (
                                  <>
                                    Book now and pay us by UPI, bank transfer or cash. We hold your seats for a limited time,
                                    but only paid seats are assured; unpaid holds are released when they expire.
                                  </>
                                )}
                              </span>
                              {o.id !== "offline" && (
                                <span className="mt-2 flex items-center gap-1.5 text-xs font-medium text-[#1f7a4d]">
                                  <ShieldCheck className="size-3.5" aria-hidden /> Seat assured once paid
                                </span>
                              )}
                            </span>
                            <span className="shrink-0 text-right">
                              <span className="block text-sm font-semibold">{amount ? formatPrice(amount) : "₹0"}</span>
                              <span className="text-xs text-stone">now</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-xs text-stone">
                      Online payments are on the way. Until then, book with Pay offline and we&apos;ll share payment details on WhatsApp.
                    </p>
                    {submitError && <p role="alert" className="text-sm text-red-700">{submitError}</p>}
                  </fieldset>
                )}
              </motion.div>
            </AnimatePresence>
          </CardContent>
        </Card>

        <div className="mt-6 flex items-center justify-between gap-3">
          <Button variant="ghost" onClick={() => go(step - 1)} disabled={step === 0 || busy}>Back</Button>
          {step < 3 ? (
            <Button onClick={next} disabled={busy || !canContinue || (step === 2 && otpSent && !verified)}>
              {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
              {step === 2 && !verified ? (busy ? "Sending code…" : "Verify number") : "Continue"}
            </Button>
          ) : (
            <Button onClick={submit} disabled={busy || !paymentOptions.find((o) => o.id === payment)?.available}>
              {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
              {busy ? "Booking…" : "Book now"}
            </Button>
          )}
        </div>
      </div>

      <aside className="h-fit lg:sticky lg:top-28" aria-label="Booking summary">
        <Card className="gap-0 overflow-hidden rounded-2xl py-0 shadow-none">
          {trip ? (
            <>
              {trip.gallery[0] && (
                <Photo src={trip.gallery[0].src} alt="" className="aspect-[16/9] w-full" sizes="360px" />
              )}
              <CardHeader className="gap-1 px-5 pt-5">
                <CardTitle className="text-lg leading-snug">{trip.title}</CardTitle>
                <p className="text-sm text-stone">{formatDuration(trip.days, trip.nights)} · {trip.startPoint}</p>
              </CardHeader>
              <CardContent className="space-y-3 px-5 pb-5 pt-4 text-sm">
                <p className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-stone"><CalendarDays className="size-4" aria-hidden /> Date</span>
                  <span className="font-medium">
                    {departure ? formatDate(departure.date) : "Not chosen"}
                    {departure && step > 0 && (
                      <button type="button" className="ml-2 text-xs text-stone underline underline-offset-2 hover:text-ink" onClick={() => go(0)}>
                        Change
                      </button>
                    )}
                  </span>
                </p>
                <p className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-stone"><Users className="size-4" aria-hidden /> Travellers</span>
                  <span className="font-medium">{travellers}</span>
                </p>
                <Separator className="!my-4" />
                <p className="flex justify-between">
                  <span className="text-stone">{formatPrice(unit)} × {travellers}</span>
                  <span>{formatPrice(total)}</span>
                </p>
                <p className="flex justify-between text-base font-semibold">
                  <span>Total</span>
                  <span>{formatPrice(total)}</span>
                </p>
                {step === 3 && (
                  <p className="flex justify-between rounded-lg bg-paper-2 px-3 py-2">
                    <span className="text-stone">Due now</span>
                    <span className="font-semibold">
                      {payment === "deposit" ? formatPrice(deposit) : payment === "full" ? formatPrice(total) : "₹0 (pay offline)"}
                    </span>
                  </p>
                )}
                <p className="pt-1 text-xs text-stone">
                  Questions first? <Link href="/contact" className="underline">Talk to us</Link>.
                </p>
              </CardContent>
            </>
          ) : (
            <CardContent className="p-5 text-sm text-stone">Pick a trip to see your summary.</CardContent>
          )}
        </Card>
      </aside>
    </div>
  );
}
