"use client";

import { useState, useTransition } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { addDepartureAction, updateDepartureAction } from "@/app/actions/admin";
import { Tone } from "@/components/admin/ui";
import { Button } from "@/components/shadcn/button";
import { Input } from "@/components/shadcn/input";
import { Label } from "@/components/shadcn/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/shadcn/select";
import { Separator } from "@/components/shadcn/separator";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/shadcn/sheet";
import type { ApiAdminDeparture, ApiAdminTrip } from "@/lib/api/types";
import { formatDate, formatPrice } from "@/lib/format";

const statusTone = { SCHEDULED: "green", CANCELLED: "grey", COMPLETED: "blue" } as const;

function DepartureRow({ dep, slug }: { dep: ApiAdminDeparture; slug: string }) {
  const [editing, setEditing] = useState(false);
  const [seats, setSeats] = useState(String(dep.seatsTotal));
  const [price, setPrice] = useState(dep.priceOverridePaise ? String(dep.priceOverridePaise / 100) : "");
  const [status, setStatus] = useState(dep.status);
  const [pending, start] = useTransition();

  const save = () =>
    start(async () => {
      const res = await updateDepartureAction(dep.id, slug, {
        seatsTotal: Number(seats),
        priceRupees: price ? Number(price) : null,
        status,
      });
      if (!res.ok) return void toast.error(res.error);
      toast.success("Departure updated");
      setEditing(false);
    });

  return (
    <li className="rounded-lg border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-medium">{formatDate(dep.startDate)} → {formatDate(dep.endDate)}</p>
          <p className="text-sm text-muted-foreground">
            {dep.seatsBooked} / {dep.seatsTotal} seats booked · {formatPrice(dep.pricePaise / 100)}
            {dep.priceOverridePaise ? " (special price)" : ""}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Tone tone={statusTone[dep.status]}>{dep.status.toLowerCase()}</Tone>
          {!editing && <Button size="sm" variant="outline" onClick={() => setEditing(true)}>Edit</Button>}
        </div>
      </div>
      {editing && (
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor={`s-${dep.id}`}>Total seats</Label>
            <Input id={`s-${dep.id}`} type="number" min={Math.max(1, dep.seatsBooked)} value={seats} onChange={(e) => setSeats(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`p-${dep.id}`}>Special price (₹)</Label>
            <Input id={`p-${dep.id}`} type="number" min={1} placeholder="Trip price" value={price} onChange={(e) => setPrice(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Status</Label>
            <Select value={status} onValueChange={(v) => setStatus(v as typeof status)}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="SCHEDULED">Scheduled</SelectItem>
                <SelectItem value="COMPLETED">Completed</SelectItem>
                <SelectItem value="CANCELLED">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex gap-2 sm:col-span-3">
            <Button size="sm" onClick={save} disabled={pending}>{pending ? "Saving…" : "Save"}</Button>
            <Button size="sm" variant="ghost" onClick={() => setEditing(false)} disabled={pending}>Cancel</Button>
          </div>
        </div>
      )}
    </li>
  );
}

export function DeparturesSheet({
  trip,
  open,
  onOpenChange,
}: {
  trip: ApiAdminTrip;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [date, setDate] = useState("");
  const [seats, setSeats] = useState("16");
  const [price, setPrice] = useState("");
  const [pending, start] = useTransition();
  const departures = [...trip.departures].sort((a, b) => a.startDate.localeCompare(b.startDate));

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!date) return void toast.error("Pick a start date.");
    start(async () => {
      const res = await addDepartureAction(trip.id, trip.slug, {
        startDate: date,
        seatsTotal: Number(seats),
        priceRupees: price ? Number(price) : undefined,
      });
      if (!res.ok) return void toast.error(res.error);
      toast.success("Departure added");
      setDate("");
      setPrice("");
    });
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader>
          <SheetTitle className="font-serif text-2xl font-normal">Departures</SheetTitle>
          <SheetDescription>
            {trip.title} · {trip.durationDays} day{trip.durationDays > 1 ? "s" : ""} · {formatPrice(trip.basePricePaise / 100)} per person
          </SheetDescription>
        </SheetHeader>
        <div className="space-y-6 px-4 pb-8">
          <form onSubmit={add} className="grid gap-3 rounded-lg border border-dashed p-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="d-date">Start date</Label>
              <Input id="d-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="d-seats">Seats</Label>
              <Input id="d-seats" type="number" min={1} max={500} value={seats} onChange={(e) => setSeats(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="d-price">Special price (₹)</Label>
              <Input id="d-price" type="number" min={1} placeholder="Optional" value={price} onChange={(e) => setPrice(e.target.value)} />
            </div>
            <Button type="submit" className="sm:col-span-3" disabled={pending}>
              <Plus /> {pending ? "Adding…" : "Add departure"}
            </Button>
          </form>
          <Separator />
          {departures.length === 0 ? (
            <p className="text-sm text-muted-foreground">No departures yet. Add the first one above.</p>
          ) : (
            <ul className="space-y-3">
              {departures.map((d) => (
                <DepartureRow key={`${d.id}-${d.seatsTotal}-${d.status}-${d.priceOverridePaise}`} dep={d} slug={trip.slug} />
              ))}
            </ul>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
