"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState, useTransition } from "react";
import { Archive, CalendarDays, Eye, EyeOff, ExternalLink, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { archiveTripAction, deleteTripAction, setTripStatusAction } from "@/app/actions/admin";
import { ConfirmAction } from "@/components/admin/ConfirmAction";
import { Button } from "@/components/shadcn/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/shadcn/dropdown-menu";
import type { ApiAdminTrip } from "@/lib/api/types";

// Loaded only when someone opens a trip's departures.
const DeparturesSheet = dynamic(() => import("./DeparturesSheet").then((m) => m.DeparturesSheet), { ssr: false });

export function TripRowActions({ trip }: { trip: ApiAdminTrip }) {
  const [departuresOpen, setDeparturesOpen] = useState(false);
  const [pending, start] = useTransition();
  const published = trip.status === "PUBLISHED";

  const toggle = () =>
    start(async () => {
      const res = await setTripStatusAction(trip.id, trip.slug, published ? "DRAFT" : "PUBLISHED");
      if (!res.ok) toast.error(res.error);
      else toast.success(published ? "Moved to drafts" : "Published on the website");
    });

  return (
    <div className="flex items-center justify-end gap-1">
      <Button variant="ghost" size="sm" onClick={() => setDeparturesOpen(true)}>
        <CalendarDays /> <span className="hidden lg:inline">Departures</span>
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label={`Actions for ${trip.title}`} disabled={pending}>
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuItem asChild>
            <Link href={`/admin/trips/${trip.id}/edit`}><Pencil /> Edit trip</Link>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setDeparturesOpen(true)}>
            <CalendarDays /> Manage departures
          </DropdownMenuItem>
          {published && (
            <DropdownMenuItem asChild>
              <Link href={`/trips/${trip.slug}`} target="_blank"><ExternalLink /> View on website</Link>
            </DropdownMenuItem>
          )}
          {trip.status !== "ARCHIVED" && (
            <DropdownMenuItem onSelect={toggle}>
              {published ? <><EyeOff /> Unpublish</> : <><Eye /> Publish</>}
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          {trip.status !== "ARCHIVED" && (
            <ConfirmAction
              trigger={<DropdownMenuItem onSelect={(e) => e.preventDefault()}><Archive /> Archive</DropdownMenuItem>}
              title={`Archive “${trip.title}”?`}
              description="It disappears from the website. Bookings and history are kept, and you can publish it again later."
              confirmLabel="Archive"
              action={() => archiveTripAction(trip.id, trip.slug)}
              success="Trip archived"
            />
          )}
          <ConfirmAction
            trigger={
              <DropdownMenuItem variant="destructive" onSelect={(e) => e.preventDefault()}>
                <Trash2 /> Delete
              </DropdownMenuItem>
            }
            title={`Delete “${trip.title}”?`}
            description="A trip that was never booked is deleted permanently, with its departures. If it has bookings it is archived instead, so no booking history is lost."
            confirmLabel="Delete"
            destructive
            action={async () => {
              const res = await deleteTripAction(trip.id, trip.slug);
              return res.ok ? { ok: true, deleted: res.data?.deleted } : res;
            }}
            success={(res) => (res.deleted ? "Trip deleted" : "Trip has bookings, so it was archived instead")}
          />
        </DropdownMenuContent>
      </DropdownMenu>
      {departuresOpen && <DeparturesSheet trip={trip} open={departuresOpen} onOpenChange={setDeparturesOpen} />}
    </div>
  );
}
