"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { setEnquiryStatusAction, setSubscriberAction } from "@/app/actions/admin";
import { Button } from "@/components/shadcn/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/shadcn/select";
import type { EnquiryStatus } from "@/lib/api/types";

export function SubscriberToggle({ id, subscribed }: { id: string; subscribed: boolean }) {
  const [pending, start] = useTransition();
  return (
    <Button
      size="sm"
      variant="outline"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const res = await setSubscriberAction(id, !subscribed);
          if (!res.ok) toast.error(res.error);
          else toast.success(subscribed ? "Unsubscribed" : "Subscribed again");
        })
      }
    >
      {subscribed ? "Unsubscribe" : "Re-subscribe"}
    </Button>
  );
}

export function EnquiryStatusSelect({ id, status }: { id: string; status: EnquiryStatus }) {
  const [pending, start] = useTransition();
  return (
    <Select
      value={status}
      disabled={pending}
      onValueChange={(v) =>
        start(async () => {
          const res = await setEnquiryStatusAction(id, v as EnquiryStatus);
          if (!res.ok) toast.error(res.error);
          else toast.success("Enquiry updated");
        })
      }
    >
      <SelectTrigger size="sm" className="w-32" aria-label="Enquiry status"><SelectValue /></SelectTrigger>
      <SelectContent>
        <SelectItem value="NEW">New</SelectItem>
        <SelectItem value="CONTACTED">Contacted</SelectItem>
        <SelectItem value="CLOSED">Closed</SelectItem>
      </SelectContent>
    </Select>
  );
}

/** Copies the visible numbers (one per line) for pasting into a WhatsApp broadcast list. */
export function CopyNumbers({ phones }: { phones: string[] }) {
  return (
    <Button
      variant="outline"
      disabled={phones.length === 0}
      onClick={async () => {
        await navigator.clipboard.writeText(phones.map((p) => `+${p}`).join("\n"));
        toast.success(`Copied ${phones.length} number${phones.length === 1 ? "" : "s"}`);
      }}
    >
      Copy numbers on this page
    </Button>
  );
}
