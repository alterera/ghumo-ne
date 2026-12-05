import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Privacy Policy",
  description: "How Ghumo Northeast collects, uses and protects your personal information.",
  path: "/privacy",
});

// NOTE: placeholder text. Have this reviewed before launch.
export default function PrivacyPage() {
  return (
    <>
      <PageHeader eyebrow="Legal" title="Privacy policy" />
      <div className="mx-auto max-w-3xl space-y-6 px-5 pb-28 leading-relaxed text-stone md:px-0">
        <p>We collect only what we need to run your trip: name, phone number, email, travel dates and ID details required for permits.</p>
        <p>Your phone number is used to confirm bookings and, if you log in, to send one-time passwords over WhatsApp. We do not sell your data.</p>
        <p>ID documents are shared only with the authorities and partners required to issue permits and are deleted after the trip as the law allows.</p>
        <p>To request access to or deletion of your data, email the address on our contact page.</p>
      </div>
    </>
  );
}
