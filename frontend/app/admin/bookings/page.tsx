import { Suspense } from "react";
import Link from "next/link";
import { ListFilters } from "@/components/admin/ListFilters";
import { NewBookingButton } from "@/components/admin/bookings/NewBookingButton";
import { AdminPagination, EmptyState, PageTitle, TableSkeleton, Tone, bookingTone, listHref, one } from "@/components/admin/ui";
import { Button } from "@/components/shadcn/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/shadcn/table";
import { getAdminBookings, getAdminTrips } from "@/lib/admin";
import { bookingStatusLabel } from "@/lib/booking-labels";
import { formatDate, formatPrice } from "@/lib/format";

export const metadata = { title: "Bookings" };

const STATUSES = ["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED", "EXPIRED"] as const;

async function BookingsTable({ searchParams }: { searchParams: PageProps<"/admin/bookings">["searchParams"] }) {
  const sp = await searchParams;
  const current = { status: one(sp.status), q: one(sp.q), departureId: one(sp.departureId) };
  const page = Math.max(1, Number(one(sp.page) ?? 1) || 1);
  const { data, meta } = await getAdminBookings({ status: current.status, search: current.q, departureId: current.departureId, page });

  const departureNote = current.departureId && (
    <p className="mb-3 text-sm text-muted-foreground">
      Showing one departure ·{" "}
      <Link href={listHref("/admin/bookings", current, { departureId: undefined })} className="underline underline-offset-4">show all</Link>
    </p>
  );
  if (data.length === 0) return <>{departureNote}<EmptyState>No bookings found.</EmptyState></>;

  return (
    <>
      {departureNote}
      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Ref</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead className="hidden md:table-cell">Trip</TableHead>
              <TableHead>Departure</TableHead>
              <TableHead className="hidden sm:table-cell">Pax</TableHead>
              <TableHead>Total / paid</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="hidden lg:table-cell">Source</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((b) => (
              <TableRow key={b.id} className="relative">
                <TableCell>
                  {/* the link covers the whole row */}
                  <Link href={`/admin/bookings/${b.id}`} className="font-medium after:absolute after:inset-0 hover:underline">
                    {b.reference}
                  </Link>
                </TableCell>
                <TableCell>{b.contactName}<span className="block text-xs text-muted-foreground">+{b.contactPhone}</span></TableCell>
                <TableCell className="hidden max-w-56 truncate md:table-cell">{b.trip.title}</TableCell>
                <TableCell>{formatDate(b.departure.startDate)}</TableCell>
                <TableCell className="hidden sm:table-cell">{b.travellersCount}</TableCell>
                <TableCell className="tabular-nums">
                  {formatPrice(b.totalAmountPaise / 100)}
                  <span className="block text-xs text-muted-foreground">{formatPrice(b.amountPaidPaise / 100)} paid</span>
                </TableCell>
                <TableCell><Tone tone={bookingTone[b.status]}>{bookingStatusLabel[b.status]}</Tone></TableCell>
                <TableCell className="hidden text-xs lg:table-cell">
                  {b.source.toLowerCase()}{b.utm.campaign ? ` · ${b.utm.campaign}` : ""}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <AdminPagination
        page={meta.page}
        totalPages={meta.totalPages}
        total={meta.total}
        noun="booking"
        href={(p) => listHref("/admin/bookings", current, { page: p })}
      />
    </>
  );
}

async function NewBooking() {
  const trips = await getAdminTrips();
  const today = new Date().toISOString().slice(0, 10);
  const bookable = trips
    .filter((t) => t.status !== "ARCHIVED")
    .map((t) => ({
      id: t.id,
      title: t.title,
      departures: t.departures
        .filter((d) => d.status === "SCHEDULED" && d.startDate >= today)
        .sort((a, b) => a.startDate.localeCompare(b.startDate))
        .map((d) => ({ id: d.id, startDate: d.startDate, seatsLeft: d.seatsAvailable, pricePaise: d.pricePaise })),
    }));
  return <NewBookingButton trips={bookable} />;
}

export default function AdminBookings(props: PageProps<"/admin/bookings">) {
  return (
    <>
      <PageTitle
        title="Bookings"
        description="Confirm, record payments, cancel and follow up."
        actions={
          <Suspense fallback={<Button disabled>New booking</Button>}>
            <NewBooking />
          </Suspense>
        }
      />
      <Suspense fallback={<div className="mb-4 h-9" />}>
        <ListFilters
          searchPlaceholder="Ref, phone or name"
          filters={[{ name: "status", label: "Statuses", options: STATUSES.map((s) => ({ value: s, label: bookingStatusLabel[s] })) }]}
        />
      </Suspense>
      <Suspense fallback={<TableSkeleton cols={7} />}>
        <BookingsTable searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
