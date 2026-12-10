import { Suspense } from "react";
import Link from "next/link";
import { BellRing, CalendarCheck, Compass, IndianRupee, MessageSquareText, Plus, Users } from "lucide-react";
import { Button } from "@/components/shadcn/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/shadcn/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/shadcn/table";
import { EmptyState, PageTitle, StatsSkeleton, TableSkeleton } from "@/components/admin/ui";
import { getDashboardSummary } from "@/lib/admin";
import { formatDate, formatPrice } from "@/lib/format";

async function Summary() {
  const s = await getDashboardSummary();
  const stats = [
    { label: "Pending bookings", value: s.pendingBookings, href: "/admin/bookings?status=PENDING", icon: CalendarCheck },
    { label: "Confirmed this month", value: s.confirmedThisMonth, href: "/admin/bookings?status=CONFIRMED", icon: CalendarCheck },
    { label: "Collected this month", value: formatPrice(s.revenueThisMonthPaise / 100), href: null, icon: IndianRupee },
    { label: "Published trips", value: s.publishedTrips, href: "/admin/trips", icon: Compass },
    { label: "Customers", value: s.customers, href: "/admin/users?role=CUSTOMER", icon: Users },
    { label: "WhatsApp subscribers", value: s.subscribers, href: "/admin/subscribers", icon: BellRing },
    { label: "New enquiries", value: s.newEnquiries, href: "/admin/enquiries?status=NEW", icon: MessageSquareText },
  ];

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(({ label, value, href, icon: Icon }) => {
          const card = (
            <Card className="h-full gap-2 py-5 transition-colors hover:border-forest/40">
              <CardHeader className="flex flex-row items-center justify-between px-5">
                <CardTitle className="text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground">{label}</CardTitle>
                <Icon className="h-4 w-4 text-muted-foreground" aria-hidden />
              </CardHeader>
              <CardContent className="px-5 font-serif text-3xl">{value}</CardContent>
            </Card>
          );
          return href ? <Link key={label} href={href}>{card}</Link> : <div key={label}>{card}</div>;
        })}
      </div>

      <h2 className="mb-3 mt-10 font-serif text-2xl">Departures in the next 30 days</h2>
      {s.upcomingDepartures.length === 0 ? (
        <EmptyState>No departures scheduled.</EmptyState>
      ) : (
        <div className="rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow><TableHead>Date</TableHead><TableHead>Trip</TableHead><TableHead>Seats booked</TableHead><TableHead /></TableRow>
            </TableHeader>
            <TableBody>
              {s.upcomingDepartures.map((d) => (
                <TableRow key={d.id}>
                  <TableCell>{formatDate(d.startDate)}</TableCell>
                  <TableCell className="font-medium">{d.trip.title}</TableCell>
                  <TableCell>
                    <SeatBar booked={d.seatsBooked} total={d.seatsTotal} />
                  </TableCell>
                  <TableCell className="text-right">
                    <Link href={`/admin/bookings?departureId=${d.id}`} className="text-sm underline underline-offset-4">Bookings</Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );
}

function SeatBar({ booked, total }: { booked: number; total: number }) {
  const pct = total ? Math.round((booked / total) * 100) : 0;
  return (
    <div className="flex items-center gap-3">
      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-forest" style={{ width: `${pct}%` }} />
      </div>
      <span className="text-sm tabular-nums">{booked} / {total}</span>
    </div>
  );
}

export default function AdminHome() {
  return (
    <>
      <PageTitle
        title="Dashboard"
        description="Today at a glance."
        actions={
          <>
            <Button asChild variant="outline"><Link href="/admin/bookings">Bookings</Link></Button>
            <Button asChild><Link href="/admin/trips/new"><Plus /> New trip</Link></Button>
          </>
        }
      />
      <Suspense fallback={<><StatsSkeleton count={8} /><div className="mt-10"><TableSkeleton rows={4} cols={4} /></div></>}>
        <Summary />
      </Suspense>
    </>
  );
}
