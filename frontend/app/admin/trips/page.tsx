import { Suspense } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { ListFilters } from "@/components/admin/ListFilters";
import { TripRowActions } from "@/components/admin/trips/TripRowActions";
import { EmptyState, PageTitle, TableSkeleton, Tone, one, tripTone } from "@/components/admin/ui";
import { Button } from "@/components/shadcn/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/shadcn/table";
import { getAdminTrips } from "@/lib/admin";
import { formatDate, formatDuration, formatPrice } from "@/lib/format";

export const metadata = { title: "Trips" };

async function TripsTable({ searchParams }: { searchParams: PageProps<"/admin/trips">["searchParams"] }) {
  const sp = await searchParams;
  const q = one(sp.q)?.toLowerCase();
  const status = one(sp.status);
  const all = await getAdminTrips();
  const trips = all.filter(
    (t) =>
      (!status || t.status === status) &&
      (!q || t.title.toLowerCase().includes(q) || t.destinations.some((d) => d.name.toLowerCase().includes(q))),
  );

  if (all.length === 0)
    return (
      <EmptyState>
        No trips yet.
        <Button asChild size="sm" className="mt-2"><Link href="/admin/trips/new"><Plus /> Create your first trip</Link></Button>
      </EmptyState>
    );
  if (trips.length === 0) return <EmptyState>No trips match these filters.</EmptyState>;

  return (
    <div className="rounded-lg border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Trip</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="hidden md:table-cell">Length</TableHead>
            <TableHead>Price</TableHead>
            <TableHead className="hidden lg:table-cell">Next departure</TableHead>
            <TableHead className="hidden lg:table-cell">Seats booked</TableHead>
            <TableHead className="text-right"><span className="sr-only">Actions</span></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {trips.map((t) => {
            const upcoming = t.departures
              .filter((d) => d.status === "SCHEDULED")
              .sort((a, b) => a.startDate.localeCompare(b.startDate));
            return (
              <TableRow key={t.id}>
                <TableCell className="max-w-72 whitespace-normal">
                  <Link href={`/admin/trips/${t.id}/edit`} className="font-medium hover:underline">{t.title}</Link>
                  <span className="block text-xs text-muted-foreground">{t.destinations.map((d) => d.name).join(", ")}</span>
                </TableCell>
                <TableCell>
                  <Tone tone={tripTone[t.status]}>{t.status.toLowerCase()}</Tone>
                  {t.isFeatured && <span className="ml-1 text-xs text-ochre-dark">★</span>}
                </TableCell>
                <TableCell className="hidden md:table-cell">{formatDuration(t.durationDays, t.durationNights)}</TableCell>
                <TableCell>{formatPrice(t.basePricePaise / 100)}</TableCell>
                <TableCell className="hidden lg:table-cell">
                  {upcoming[0] ? formatDate(upcoming[0].startDate) : <span className="text-muted-foreground">None</span>}
                  {upcoming.length > 1 && <span className="text-xs text-muted-foreground"> +{upcoming.length - 1} more</span>}
                </TableCell>
                <TableCell className="hidden tabular-nums lg:table-cell">
                  {upcoming.reduce((n, d) => n + d.seatsBooked, 0)} / {upcoming.reduce((n, d) => n + d.seatsTotal, 0)}
                </TableCell>
                <TableCell><TripRowActions trip={t} /></TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

export default function AdminTrips(props: PageProps<"/admin/trips">) {
  return (
    <>
      <PageTitle
        title="Trips"
        description="Create, edit, publish and schedule departures."
        actions={<Button asChild><Link href="/admin/trips/new"><Plus /> New trip</Link></Button>}
      />
      <Suspense fallback={<div className="mb-4 h-9" />}>
        <ListFilters
          searchPlaceholder="Search trips or destinations"
          filters={[
            {
              name: "status",
              label: "Statuses",
              options: [
                { value: "PUBLISHED", label: "Published" },
                { value: "DRAFT", label: "Draft" },
                { value: "ARCHIVED", label: "Archived" },
              ],
            },
          ]}
        />
      </Suspense>
      <Suspense fallback={<TableSkeleton cols={6} />}>
        <TripsTable searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
