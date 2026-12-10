"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { createBookingAction } from "@/app/actions/admin";
import { Button } from "@/components/shadcn/button";
import { Input } from "@/components/shadcn/input";
import { Label } from "@/components/shadcn/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/shadcn/select";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/shadcn/sheet";
import { Switch } from "@/components/shadcn/switch";
import { Textarea } from "@/components/shadcn/textarea";
import { formatDate, formatPrice } from "@/lib/format";

export type BookableTrip = {
  id: string;
  title: string;
  departures: { id: string; startDate: string; seatsLeft: number; pricePaise: number }[];
};

/** Enter a booking taken over WhatsApp or the phone. Seats are reserved immediately. */
export function NewBookingSheet({
  trips,
  open,
  onOpenChange,
}: {
  trips: BookableTrip[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [tripId, setTripId] = useState(trips[0]?.id ?? "");
  const [departureId, setDepartureId] = useState("");
  const [f, setF] = useState({ phone: "", name: "", email: "", travellers: "1", price: "", notes: "" });
  const [source, setSource] = useState<"WHATSAPP" | "ADMIN">("WHATSAPP");
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState("");

  const trip = trips.find((t) => t.id === tripId);
  const departure = trip?.departures.find((d) => d.id === departureId);
  const unit = f.price ? Number(f.price) : (departure?.pricePaise ?? 0) / 100;
  const total = unit * (Number(f.travellers) || 0);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!departure) return setError("Choose a departure.");
    if (!/^[6-9]\d{9}$/.test(f.phone)) return setError("Enter the customer's 10-digit mobile number.");
    if (f.name.trim().length < 2) return setError("Enter the customer's name.");
    const travellers = Number(f.travellers);
    if (!(travellers >= 1)) return setError("At least one traveller.");
    if (travellers > departure.seatsLeft) return setError(`Only ${departure.seatsLeft} seats left on this departure.`);

    start(async () => {
      const res = await createBookingAction({
        departureId: departure.id,
        phone: f.phone,
        contactName: f.name.trim(),
        contactEmail: f.email.trim(),
        travellersCount: travellers,
        source,
        unitPriceRupees: f.price ? Number(f.price) : undefined,
        confirm,
        internalNotes: f.notes.trim(),
      });
      if (!res.ok) return setError(res.error);
      toast.success(`Booking ${res.data?.reference ?? ""} created`);
      onOpenChange(false);
      if (res.data) router.push(`/admin/bookings/${res.data.id}`);
    });
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <form onSubmit={submit} className="flex min-h-full flex-col">
          <SheetHeader>
            <SheetTitle className="font-serif text-2xl font-normal">New booking</SheetTitle>
            <SheetDescription>For bookings taken on WhatsApp or the phone. Seats are reserved straight away.</SheetDescription>
          </SheetHeader>

          <div className="flex-1 space-y-4 px-4">
            <div className="space-y-1.5">
              <Label>Trip</Label>
              <Select value={tripId} onValueChange={(v) => { setTripId(v); setDepartureId(""); }}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Choose a trip" /></SelectTrigger>
                <SelectContent>
                  {trips.map((t) => <SelectItem key={t.id} value={t.id}>{t.title}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Departure</Label>
              <Select value={departureId} onValueChange={setDepartureId} disabled={!trip?.departures.length}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder={trip?.departures.length ? "Choose a date" : "No upcoming departures"} />
                </SelectTrigger>
                <SelectContent>
                  {trip?.departures.map((d) => (
                    <SelectItem key={d.id} value={d.id} disabled={d.seatsLeft === 0}>
                      {formatDate(d.startDate)} · {d.seatsLeft} seats left · {formatPrice(d.pricePaise / 100)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="nb-phone">Mobile number</Label>
                <Input id="nb-phone" inputMode="numeric" placeholder="98765 43210" value={f.phone} onChange={(e) => setF((p) => ({ ...p, phone: e.target.value.replace(/\D/g, "").slice(0, 10) }))} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="nb-name">Customer name</Label>
                <Input id="nb-name" value={f.name} onChange={set("name")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="nb-email">Email (optional)</Label>
                <Input id="nb-email" type="email" value={f.email} onChange={set("email")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="nb-pax">Travellers</Label>
                <Input id="nb-pax" type="number" min={1} max={departure?.seatsLeft ?? 50} value={f.travellers} onChange={set("travellers")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="nb-price">Agreed price per person (₹)</Label>
                <Input id="nb-price" type="number" min={0} placeholder={departure ? String(departure.pricePaise / 100) : "Departure price"} value={f.price} onChange={set("price")} />
              </div>
              <div className="space-y-1.5">
                <Label>Booked via</Label>
                <Select value={source} onValueChange={(v) => setSource(v as typeof source)}>
                  <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="WHATSAPP">WhatsApp</SelectItem>
                    <SelectItem value="ADMIN">Phone / in person</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="nb-notes">Internal notes</Label>
              <Textarea id="nb-notes" rows={3} value={f.notes} onChange={set("notes")} />
            </div>
            <label className="flex items-center justify-between gap-3 rounded-md border bg-card p-3 text-sm">
              <span>
                <span className="block font-medium">Confirm now</span>
                <span className="text-muted-foreground">Otherwise the seats are held as “awaiting payment”.</span>
              </span>
              <Switch checked={confirm} onCheckedChange={setConfirm} />
            </label>
            {departure && (
              <p className="text-sm">Total: <strong>{formatPrice(total)}</strong></p>
            )}
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          </div>

          <SheetFooter className="border-t">
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="animate-spin" />} Create booking
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
