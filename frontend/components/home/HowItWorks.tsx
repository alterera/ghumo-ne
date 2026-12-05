import { Reveal } from "@/components/motion/Reveal";

const steps = [
  { n: "1", t: "Pick a trip", d: "Browse trips and upcoming departures. Every page lists the day-by-day plan, price and what is included." },
  { n: "2", t: "Talk to us", d: "Book online or message us on WhatsApp. A real person confirms your seat and answers every question." },
  { n: "3", t: "Pack and go", d: "You get a pre-trip briefing, a packing list and a group chat. We take care of the rest." },
];

export function HowItWorks() {
  return (
    <section className="bg-paper-2 py-20 md:py-28" aria-labelledby="how-title">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <Reveal>
          <h2 id="how-title" className="font-serif text-4xl md:text-5xl">How it works</h2>
        </Reveal>
        <ol className="mt-12 grid gap-10 md:grid-cols-3">
          {steps.map((s, i) => (
            <Reveal as="li" key={s.n} delay={i * 0.1}>
              <span className="font-serif text-6xl text-ochre">{s.n}</span>
              <h3 className="mt-4 font-serif text-2xl">{s.t}</h3>
              <p className="mt-3 text-sm leading-relaxed text-stone">{s.d}</p>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
