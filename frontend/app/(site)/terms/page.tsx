import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Terms & Cancellation Policy",
  description: "Booking terms, payments, cancellations and responsibilities for Ghumo Northeast group trips.",
  path: "/terms",
});

// NOTE: placeholder text. Have this reviewed before launch.
export default function TermsPage() {
  return (
    <>
      <PageHeader eyebrow="Legal" title="Terms & cancellation" />
      <div className="mx-auto max-w-3xl space-y-6 px-5 pb-28 leading-relaxed text-stone md:px-0">
        <p><strong className="text-ink">Booking.</strong> A seat is confirmed once the advance payment is received and acknowledged by us.</p>
        <p><strong className="text-ink">Cancellation.</strong> Up to 15 days before departure: full refund minus a processing fee. 14 to 7 days: 50%. Within 7 days: no refund.</p>
        <p><strong className="text-ink">Changes.</strong> We may alter itineraries for weather, safety or government restrictions. Unused services will be refunded where recoverable.</p>
        <p><strong className="text-ink">Travellers.</strong> You are responsible for carrying valid ID and disclosing health conditions relevant to the trip.</p>
      </div>
    </>
  );
}
