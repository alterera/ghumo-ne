"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Flag, IndianRupee, XCircle } from "lucide-react";
import { toast } from "sonner";
import { recordPaymentAction, updateBookingNotesAction, updateBookingStatusAction } from "@/app/actions/admin";
import { ConfirmAction } from "@/components/admin/ConfirmAction";
import { Button } from "@/components/shadcn/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/shadcn/card";
import { Input } from "@/components/shadcn/input";
import { Label } from "@/components/shadcn/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/shadcn/select";
import { Textarea } from "@/components/shadcn/textarea";
import type { BookingStatus } from "@/lib/api/types";
import { paymentMethods } from "@/lib/booking-labels";

export function BookingActions({
  booking,
}: {
  booking: { id: string; reference: string; status: BookingStatus; balancePaise: number; internalNotes: string };
}) {
  const [pending, start] = useTransition();
  const [amount, setAmount] = useState(booking.balancePaise ? String(booking.balancePaise / 100) : "");
  const [method, setMethod] = useState("UPI");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState(booking.internalNotes);
  const [cancelReason, setCancelReason] = useState("");

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, success: string) =>
    start(async () => {
      const res = await fn();
      if (!res.ok) toast.error(res.error ?? "Something went wrong.");
      else toast.success(success);
    });

  const active = booking.status === "PENDING" || booking.status === "CONFIRMED";

  return (
    <div className="space-y-6">
      {active && booking.balancePaise > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><IndianRupee className="h-4 w-4" /> Record a payment</CardTitle>
            {booking.status === "PENDING" && <CardDescription>Recording a payment also confirms the booking.</CardDescription>}
          </CardHeader>
          <CardContent>
            <form
              className="grid gap-4 sm:grid-cols-3"
              onSubmit={(e) => {
                e.preventDefault();
                const value = Number(amount);
                if (!value || value <= 0) return void toast.error("Enter the amount received.");
                run(
                  () => recordPaymentAction(booking.id, { amountRupees: value, method, reference }),
                  booking.status === "PENDING" ? "Payment recorded and booking confirmed" : "Payment recorded",
                );
              }}
            >
              <div className="space-y-1.5">
                <Label htmlFor="p-amount">Amount (₹)</Label>
                <Input id="p-amount" type="number" min={1} step="1" value={amount} onChange={(e) => setAmount(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Method</Label>
                <Select value={method} onValueChange={setMethod}>
                  <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {paymentMethods.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-ref">UTR / reference</Label>
                <Input id="p-ref" value={reference} onChange={(e) => setReference(e.target.value)} />
              </div>
              <div className="sm:col-span-3">
                <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Record payment"}</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {active && (
        <Card>
          <CardHeader>
            <CardTitle>Status</CardTitle>
            <CardDescription>Cancelling releases the seats back to the departure.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-end gap-3">
            {booking.status === "PENDING" && (
              <ConfirmAction
                trigger={<Button disabled={pending}><CheckCircle2 /> Confirm without payment</Button>}
                title={`Confirm ${booking.reference}?`}
                description="The customer gets a WhatsApp confirmation. Record the payment later."
                confirmLabel="Confirm booking"
                action={() => updateBookingStatusAction(booking.id, "CONFIRMED")}
                success="Booking confirmed"
              />
            )}
            {booking.status === "CONFIRMED" && (
              <ConfirmAction
                trigger={<Button variant="outline" disabled={pending}><Flag /> Mark trip completed</Button>}
                title={`Mark ${booking.reference} as completed?`}
                description="Use this after the trip has happened."
                confirmLabel="Mark completed"
                action={() => updateBookingStatusAction(booking.id, "COMPLETED")}
                success="Booking marked completed"
              />
            )}
            <div className="flex flex-1 flex-wrap items-end gap-3">
              <div className="min-w-56 flex-1 space-y-1.5">
                <Label htmlFor="c-reason">Cancellation reason</Label>
                <Input id="c-reason" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} placeholder="Required to cancel" />
              </div>
              <ConfirmAction
                trigger={<Button variant="outline" className="text-destructive" disabled={pending || !cancelReason.trim()}><XCircle /> Cancel booking</Button>}
                title={`Cancel ${booking.reference}?`}
                description="The seats go back on sale. This cannot be undone."
                confirmLabel="Cancel booking"
                destructive
                action={() => updateBookingStatusAction(booking.id, "CANCELLED", cancelReason.trim())}
                success="Booking cancelled; seats released"
              />
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Internal notes</CardTitle>
          <CardDescription>Only the team sees these.</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              run(() => updateBookingNotesAction(booking.id, notes), "Notes saved");
            }}
          >
            <Textarea aria-label="Internal notes" rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} />
            <Button type="submit" variant="outline" disabled={pending}>Save notes</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
