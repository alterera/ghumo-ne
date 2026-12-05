import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { ContactForm } from "@/components/layout/ContactForm";
import { buildMetadata, siteConfig } from "@/lib/seo";
import { whatsappLink } from "@/lib/whatsapp";

export const metadata: Metadata = buildMetadata({
  title: "Contact Us",
  description:
    "Talk to Ghumo Northeast on WhatsApp, phone or email, or send us a message. We reply within a few hours.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <>
      <PageHeader
        eyebrow="Contact"
        title="Let's plan your trip."
        intro="Fastest on WhatsApp. Or send a message and we will call you back."
      />
      <div className="mx-auto grid max-w-7xl gap-16 px-5 pb-28 md:grid-cols-[1fr_1.2fr] md:px-8">
        <div className="space-y-8">
          <div>
            <h2 className="text-xs uppercase tracking-[0.2em] text-stone">WhatsApp</h2>
            <a
              href={whatsappLink("Hi Ghumo Northeast!")}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-block font-serif text-3xl underline decoration-ochre decoration-2 underline-offset-8"
            >
              {siteConfig.phone}
            </a>
          </div>
          <div>
            <h2 className="text-xs uppercase tracking-[0.2em] text-stone">Email</h2>
            <a href={`mailto:${siteConfig.email}`} className="mt-2 inline-block text-lg hover:text-ochre-dark">
              {siteConfig.email}
            </a>
          </div>
          <div>
            <h2 className="text-xs uppercase tracking-[0.2em] text-stone">Office</h2>
            <p className="mt-2 text-lg">{siteConfig.address}</p>
          </div>
          <div>
            <h2 className="text-xs uppercase tracking-[0.2em] text-stone">Hours</h2>
            <p className="mt-2 text-lg">Mon–Sat, 9:00 AM – 8:00 PM IST</p>
          </div>
        </div>
        <ContactForm />
      </div>
    </>
  );
}
