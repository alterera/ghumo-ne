import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { BookingActions } from "@/components/admin/BookingActions";
import { Tone, bookingTone } from "@/components/admin/ui";
import { Button } from "@/components/shadcn/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/shadcn/card";
import { Skeleton } from "@/components/shadcn/skeleton";
import { getAdminBooking } from "@/lib/admin";
import { ApiError } from "@/lib/api/client";
import { bookingStatusLabel } from "@/lib/booking-labels";
import { formatDate, formatPrice } from "@/lib/format";

export const metadata = { title: "Booking" };

const dateTime = (iso: string) => new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

function Rows({ rows }: { rows: [string, React.ReactNode][] }) {
  return (
    <dl className="divide-y text-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="grid gap-1 py-2.5 sm:grid-cols-[160px_1fr]">
          <dt className="text-muted-foreground">{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

async function Booking({ params }: { params: PageProps<"/admin/bookings/[id]">["params"] }) {
  const { id } = await params;
  const b = await getAdminBooking(id).catch((err) => {
    if (err instanceof ApiError && (err.status === 404 || err.status === 400)) notFound();
    throw err;
  });
  const firstName = b.contactName.split(" ")[0];
  const waText = `Hi ${firstName}, this is Ghumo Northeast about your booking ${b.reference} (${b.trip.title}, ${formatDate(b.departure.startDate)}).`;

  return (
    <div className="max-w-5xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl md:text-4xl">{b.reference}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <Tone tone={bookingTone[b.status]}>{bookingStatusLabel[b.status]}</Tone>
            <span>Booked {dateTime(b.createdAt)}</span>
          </div>
        </div>
        <Button asChild className="bg-[#1f7a4d] hover:bg-[#186a40]">
          <a href={`https://wa.me/${b.contactPhone}?text=${encodeURIComponent(waText)}`} target="_blank" rel="noopener noreferrer">
            <MessageCircle /> Message on WhatsApp
          </a>
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle>Trip</CardTitle></CardHeader>
            <CardContent>
              <Rows
                rows={[
                  ["Trip", <Link key="t" href={`/trips/${b.trip.slug}`} className="underline underline-offset-4">{b.trip.title}</Link>],
                  ["Departure", `${formatDate(b.departure.startDate)} → ${formatDate(b.departure.endDate)}`],
                  ["Travellers", b.travellersCount],
                  ...(b.travellers.length
                    ? [["Names", b.travellers.map((t) => `${t.fullName}${t.age ? ` (${t.age})` : ""}`).join(", ")] as [string, string]]
                    : []),
                  ...(b.customerNotes ? [["Customer notes", b.customerNotes] as [string, string]] : []),
                ]}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Payments</CardTitle></CardHeader>
            <CardContent>
              <Rows
                rows={[
                  ["Price", `${formatPrice(b.unitPricePaise / 100)} × ${b.travellersCount} = ${formatPrice(b.totalAmountPaise / 100)}`],
                  ["Paid", formatPrice(b.amountPaidPaise / 100)],
                  ["Balance", <strong key="bal">{formatPrice(b.balancePaise / 100)}</strong>],
                ]}
              />
              {b.payments.length > 0 && (
                <ul className="mt-4 divide-y rounded-md border text-sm">
                  {b.payments.map((p) => (
                    <li key={p.id} className="flex flex-wrap justify-between gap-3 p-3">
                      <span>
                        <strong>{formatPrice(p.amountPaise / 100)}</strong> · {p.method?.replace("_", " ").toLowerCase()}
                        {p.reference ? ` · ${p.reference}` : ""}
                      </span>
                      <span className="text-muted-foreground">{p.paidAt ? dateTime(p.paidAt) : p.status.toLowerCase()}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <BookingActions
            booking={{ id: b.id, reference: b.reference, status: b.status, balancePaise: b.balancePaise, internalNotes: b.internalNotes ?? "" }}
          />
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle>Customer</CardTitle></CardHeader>
            <CardContent>
              <Rows
                rows={[
                  ["Name", b.contactName],
                  ["Phone", <a key="p" href={`tel:+${b.contactPhone}`} className="underline underline-offset-4">+{b.contactPhone}</a>],
                  ...(b.contactEmail ? [["Email", b.contactEmail] as [string, string]] : []),
                  ["Account", <Link key="u" href={`/admin/users?q=${b.user.phone.slice(2)}`} className="underline underline-offset-4">View user</Link>],
                ]}
              />
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Timeline</CardTitle></CardHeader>
            <CardContent>
              <Rows
                rows={[
                  ["Source", `${b.source.toLowerCase()}${b.utm.source ? ` · ${b.utm.source}/${b.utm.medium ?? "-"}/${b.utm.campaign ?? "-"}` : ""}`],
                  ["Booked", dateTime(b.createdAt)],
                  ...(b.holdExpiresAt && b.status === "PENDING" ? [["Hold expires", dateTime(b.holdExpiresAt)] as [string, string]] : []),
                  ...(b.confirmedAt ? [["Confirmed", dateTime(b.confirmedAt)] as [string, string]] : []),
                  ...(b.cancelledAt ? [["Cancelled", dateTime(b.cancelledAt)] as [string, string]] : []),
                  ...(b.cancellationReason ? [["Reason", b.cancellationReason] as [string, string]] : []),
                ]}
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function AdminBookingPage(props: PageProps<"/admin/bookings/[id]">) {
  return (
    <>
      <p className="mb-4 text-sm"><Link href="/admin/bookings" className="text-muted-foreground hover:underline">← All bookings</Link></p>
      <Suspense
        fallback={
          <div className="grid max-w-5xl gap-6 lg:grid-cols-[1fr_380px]" aria-busy>
            <div className="space-y-6"><Skeleton className="h-10 w-48" /><Skeleton className="h-56" /><Skeleton className="h-40" /></div>
            <Skeleton className="h-72" />
          </div>
        }
      >
        <Booking params={props.params} />
      </Suspense>
    </>
  );
}
