import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { CancelBookingButton } from "@/components/account/CancelBookingButton";
import { ButtonLink } from "@/components/ui/Button";
import { getSession } from "@/lib/auth";
import { bookingStatusLabel, getMyBookings } from "@/lib/bookings";
import { formatDate, formatPrice } from "@/lib/format";
import { whatsappLink } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "My account",
  robots: { index: false, follow: false },
};

const statusTone: Record<string, string> = {
  PENDING: "bg-ochre/15 text-ochre-dark",
  CONFIRMED: "bg-moss/15 text-forest",
  COMPLETED: "bg-line text-stone",
  CANCELLED: "bg-line text-stone",
  EXPIRED: "bg-line text-stone",
};

async function Account() {
  const session = await getSession();
  if (!session) redirect("/login?next=/account");
  const bookings = await getMyBookings(session.accessToken);

  return (
    <div className="mx-auto max-w-3xl px-5 pb-28 md:px-0">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-sm border border-line bg-paper-2 p-6">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-stone">Signed in as</p>
          <p className="mt-1 font-serif text-2xl">+91 {session.phone}</p>
        </div>
        <div className="flex items-center gap-4">
          {session.role !== "CUSTOMER" && (
            <Link href="/admin" className="text-sm underline underline-offset-4">Admin panel</Link>
          )}
          <LogoutButton />
        </div>
      </div>

      <h2 className="mt-14 font-serif text-3xl">My bookings</h2>
      {bookings.length === 0 ? (
        <>
          <p className="mt-3 text-stone">You have no bookings yet.</p>
          <ButtonLink href="/trips" className="mt-6">Find a trip</ButtonLink>
        </>
      ) : (
        <ul className="mt-6 space-y-4">
          {bookings.map((b) => (
            <li key={b.reference} className="rounded-sm border border-line p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Link href={`/trips/${b.trip.slug}`} className="font-serif text-xl hover:text-ochre-dark">
                    {b.trip.title}
                  </Link>
                  <p className="mt-1 text-sm text-stone">
                    {formatDate(b.departure.startDate)} · {b.travellersCount}{" "}
                    {b.travellersCount === 1 ? "traveller" : "travellers"} · Ref {b.reference}
                  </p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-medium ${statusTone[b.status]}`}>
                  {bookingStatusLabel[b.status]}
                </span>
              </div>
              <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-2 text-sm">
                <div><dt className="inline text-stone">Total </dt><dd className="inline font-medium">{formatPrice(b.totalAmountPaise / 100)}</dd></div>
                <div><dt className="inline text-stone">Paid </dt><dd className="inline font-medium">{formatPrice(b.amountPaidPaise / 100)}</dd></div>
                {b.balancePaise > 0 && b.status !== "CANCELLED" && b.status !== "EXPIRED" && (
                  <div><dt className="inline text-stone">Balance </dt><dd className="inline font-medium">{formatPrice(b.balancePaise / 100)}</dd></div>
                )}
              </dl>
              {b.status === "PENDING" && (
                <div className="mt-4 flex flex-wrap items-center gap-5">
                  <a
                    href={whatsappLink(`Hi Ghumo Northeast! I'd like to pay for booking ${b.reference} (${b.trip.title}, ${formatDate(b.departure.startDate)}).`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="press inline-flex items-center rounded-full bg-[#1f7a4d] px-5 py-2 text-sm font-medium text-white hover:bg-[#186a40]"
                  >
                    Pay on WhatsApp
                  </a>
                  {b.holdExpiresAt && (
                    <span className="text-xs text-stone">
                      Seats held until{" "}
                      {new Date(b.holdExpiresAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
                    </span>
                  )}
                  {b.amountPaidPaise === 0 && <CancelBookingButton reference={b.reference} />}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function AccountPage() {
  return (
    <>
      <PageHeader eyebrow="Account" title="Your journeys." />
      <Suspense fallback={<div className="h-40" aria-busy />}>
        <Account />
      </Suspense>
    </>
  );
}
