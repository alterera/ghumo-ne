"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { cancelBookingAction } from "@/app/actions/bookings";

export function CancelBookingButton({ reference }: { reference: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  async function cancel() {
    setBusy(true);
    const res = await cancelBookingAction(reference);
    setBusy(false);
    setConfirming(false);
    if (!res.ok) return toast.error(res.error ?? "Could not cancel the booking.");
    toast.success("Booking cancelled");
    router.refresh();
  }

  if (!confirming) {
    return (
      <button type="button" className="text-sm underline underline-offset-4" onClick={() => setConfirming(true)}>
        Cancel booking
      </button>
    );
  }
  return (
    <span className="flex items-center gap-3 text-sm">
      Release these seats?
      <button type="button" disabled={busy} className="font-medium text-red-700 underline" onClick={cancel}>
        {busy ? "Cancelling…" : "Yes, cancel"}
      </button>
      <button type="button" className="underline" onClick={() => setConfirming(false)}>
        Keep
      </button>
    </span>
  );
}
