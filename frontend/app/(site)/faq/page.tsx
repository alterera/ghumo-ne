import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "FAQ: Booking, Permits, Safety & Payments",
  description:
    "Answers about booking group trips, permits for Bhutan and Arunachal, cancellations, safety and what to pack.",
  path: "/faq",
});

const faqs = [
  { q: "How do I book a trip?", a: "Pick a trip and departure, fill the booking form, and confirm on WhatsApp. Your seat is held once we confirm the advance." },
  { q: "Do you handle permits?", a: "Yes. We arrange Bhutan entry, Inner Line Permits and park permits. You only need to share valid photo ID." },
  { q: "Can I join solo?", a: "Absolutely. Most groups include solo travellers, and our trip leads make sure everyone is included." },
  { q: "What is your cancellation policy?", a: "Full refund minus a small processing fee up to 15 days before departure, 50% from 14 to 7 days, and no refund within 7 days." },
  { q: "What if the weather or roads force a change?", a: "Safety comes first. We reroute or reschedule, and refund unused services if we cannot deliver the plan." },
  { q: "Is this suitable for seniors and children?", a: "Easy-rated trips usually are. Tell us ages and health notes at booking and we will advise honestly." },
];

export default function FaqPage() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqs.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }}
      />
      <PageHeader eyebrow="FAQ" title="Questions, answered." />
      <div className="mx-auto max-w-3xl divide-y divide-line border-y border-line px-5 md:px-0">
        {faqs.map((f) => (
          <details key={f.q} className="group py-6">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-serif text-xl [&::-webkit-details-marker]:hidden">
              {f.q}
              <span aria-hidden className="text-2xl transition-transform duration-200 group-open:rotate-45">+</span>
            </summary>
            <p className="mt-3 leading-relaxed text-stone">{f.a}</p>
          </details>
        ))}
      </div>
      <div className="h-28" />
    </>
  );
}
