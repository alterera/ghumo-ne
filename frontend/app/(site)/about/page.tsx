import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { Photo } from "@/components/ui/Photo";
import { Reveal } from "@/components/motion/Reveal";
import { ButtonLink } from "@/components/ui/Button";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "About Us",
  description:
    "Ghumo Northeast is a travel agency from Northeast India running small-group trips with local guides, clear pricing and safety-first planning.",
  path: "/about",
});

// NOTE: copy is placeholder; replace with the agency's real story, team and credentials.
const values = [
  { t: "Honest planning", d: "We tell you about long drives, rain and altitude before you book, not after." },
  { t: "Local first", d: "Homestays, local guides and village-run experiences, so travel money stays here." },
  { t: "Safety above schedule", d: "We change plans for weather, health and road conditions without argument." },
  { t: "Together", d: "Group trips with one trip lead who stays with you from pickup to drop." },
];

export default function AboutPage() {
  return (
    <>
      <PageHeader
        eyebrow="About us"
        title="Travel planned by people who live here."
        intro="Ghumo means 'to wander'. We started as friends organising weekend trips and grew into a team that runs journeys across the Northeast and Bhutan."
      />
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <Photo src="tone:kaziranga" alt="Morning light over a Northeast landscape" className="aspect-[21/9] w-full" />
      </div>
      <section className="mx-auto grid max-w-7xl gap-12 px-5 py-24 md:grid-cols-2 md:px-8">
        <Reveal>
          <h2 className="font-serif text-4xl md:text-5xl">How we began</h2>
        </Reveal>
        <Reveal delay={0.1}>
          <div className="space-y-5 leading-relaxed text-stone">
            <p>
              Our first trip was a day crossing into Bhutan for eleven friends. Word spread through
              Instagram and WhatsApp groups, and the next trip filled in two days.
            </p>
            <p>
              Today we plan every itinerary ourselves, work with the same guides and homestays year
              after year, and announce each departure openly so you can see dates, seats and prices.
            </p>
          </div>
        </Reveal>
      </section>
      <section className="bg-paper-2 py-24">
        <div className="mx-auto max-w-7xl px-5 md:px-8">
          <h2 className="font-serif text-4xl md:text-5xl">What we stand for</h2>
          <ul className="mt-12 grid gap-10 md:grid-cols-4">
            {values.map((v, i) => (
              <Reveal as="li" key={v.t} delay={i * 0.08}>
                <h3 className="font-serif text-2xl">{v.t}</h3>
                <p className="mt-3 text-sm leading-relaxed text-stone">{v.d}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>
      <section className="mx-auto max-w-3xl px-5 py-24 text-center md:px-8">
        <h2 className="font-serif text-4xl">Come travel with us.</h2>
        <div className="mt-8 flex justify-center gap-4">
          <ButtonLink href="/trips">See trips</ButtonLink>
          <ButtonLink href="/contact" variant="outline">Contact us</ButtonLink>
        </div>
      </section>
    </>
  );
}
