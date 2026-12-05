"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Field, inputClass } from "@/components/ui/Field";
import { submitEnquiryAction } from "@/app/actions/enquiries";

export function ContactForm() {
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    const res = await submitEnquiryAction({
      name: String(data.get("name") ?? ""),
      phone: String(data.get("phone") ?? ""),
      email: String(data.get("email") ?? ""),
      message: String(data.get("message") ?? ""),
    });
    setBusy(false);
    if (!res.ok) return toast.error(res.error ?? "Could not send your message.");
    form.reset();
    toast.success("Message sent. We usually reply within a few hours.");
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <Field label="Your name" htmlFor="name">
        <input id="name" name="name" required minLength={2} autoComplete="name" className={inputClass} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Phone / WhatsApp" htmlFor="phone">
          <input id="phone" name="phone" type="tel" required inputMode="tel" autoComplete="tel" className={inputClass} />
        </Field>
        <Field label="Email (optional)" htmlFor="email">
          <input id="email" name="email" type="email" autoComplete="email" className={inputClass} />
        </Field>
      </div>
      <Field label="How can we help?" htmlFor="message">
        <textarea id="message" name="message" required minLength={10} rows={5} className={inputClass} />
      </Field>
      <Button type="submit" disabled={busy}>
        {busy ? "Sending…" : "Send message"}
      </Button>
    </form>
  );
}
