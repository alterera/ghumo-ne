"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Field, inputClass } from "@/components/ui/Field";
import {
  recordPaymentAction,
  updateBookingNotesAction,
  updateBookingStatusAction,
} from "@/app/actions/admin";
import type { BookingStatus } from "@/lib/api/types";

const METHODS = [
  ["UPI", "UPI"],
  ["BANK_TRANSFER", "Bank transfer"],
  ["CASH", "Cash"],
  ["CARD", "Card"],
  ["OTHER", "Other"],
] as const;

export function BookingActions({
  booking,
}: {
  booking: { id: string; status: BookingStatus; balancePaise: number; internalNotes: string };
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [amount, setAmount] = useState(booking.balancePaise ? String(booking.balancePaise / 100) : "");
  const [method, setMethod] = useState("UPI");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState(booking.internalNotes);
  const [cancelReason, setCancelReason] = useState("");

  async function run(fn: () => Promise<{ ok: boolean; error?: string }>, success: string) {
    setBusy(true);
    const res = await fn();
    setBusy(false);
    if (!res.ok) return toast.error(res.error ?? "Something went wrong.");
    toast.success(success);
    router.refresh();
  }

  const active = booking.status === "PENDING" || booking.status === "CONFIRMED";

  return (
    <div className="mt-10 space-y-10">
      {active && booking.balancePaise > 0 && (
        <form
          className="space-y-4 rounded-sm border border-line p-5"
          onSubmit={(e) => {
            e.preventDefault();
            const value = Number(amount);
            if (!value || value <= 0) return toast.error("Enter the amount received.");
            void run(
              () => recordPaymentAction(booking.id, { amountRupees: value, method, reference }),
              booking.status === "PENDING" ? "Payment recorded and booking confirmed" : "Payment recorded",
            );
          }}
        >
          <h2 className="font-serif text-2xl">Record a payment</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Amount (₹)" htmlFor="p-amount">
              <input id="p-amount" type="number" min={1} step="1" className={inputClass} value={amount} onChange={(e) => setAmount(e.target.value)} />
            </Field>
            <Field label="Method" htmlFor="p-method">
              <select id="p-method" className={inputClass} value={method} onChange={(e) => setMethod(e.target.value)}>
                {METHODS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </Field>
            <Field label="UTR / reference" htmlFor="p-ref">
              <input id="p-ref" className={inputClass} value={reference} onChange={(e) => setReference(e.target.value)} />
            </Field>
          </div>
          <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Record payment"}</Button>
          {booking.status === "PENDING" && <p className="text-xs text-stone">Recording a payment also confirms the booking.</p>}
        </form>
      )}

      {active && (
        <div className="flex flex-wrap items-end gap-4">
          {booking.status === "PENDING" && (
            <Button disabled={busy} onClick={() => run(() => updateBookingStatusAction(booking.id, "CONFIRMED"), "Booking confirmed")}>
              Confirm without payment
            </Button>
          )}
          <Field label="Cancellation reason" htmlFor="c-reason">
            <input id="c-reason" className={inputClass} value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} />
          </Field>
          <Button
            variant="outline"
            disabled={busy || !cancelReason.trim()}
            onClick={() => run(() => updateBookingStatusAction(booking.id, "CANCELLED", cancelReason.trim()), "Booking cancelled; seats released")}
          >
            Cancel booking
          </Button>
        </div>
      )}

      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          void run(() => updateBookingNotesAction(booking.id, notes), "Notes saved");
        }}
      >
        <Field label="Internal notes (not visible to the customer)" htmlFor="n-notes">
          <textarea id="n-notes" rows={4} className={inputClass} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
        <Button type="submit" variant="outline" disabled={busy}>Save notes</Button>
      </form>
    </div>
  );
}
