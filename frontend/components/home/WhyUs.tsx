import { Reveal } from "@/components/motion/Reveal";

// NOTE: placeholder figures. Replace with the agency's real numbers.
const stats = [
  { v: "120+", l: "Group trips run" },
  { v: "2,400+", l: "Travellers hosted" },
  { v: "6", l: "Destinations" },
  { v: "4.8/5", l: "Average rating" },
];

const pillars = [
  { t: "Local guides", d: "Born and raised in the places we take you." },
  { t: "All permits handled", d: "Inner Line, Bhutan and park permits sorted before you leave." },
  { t: "Transparent pricing", d: "What is included and excluded is listed on every trip page." },
  { t: "Small groups", d: "Capped group sizes so nobody is a number." },
];

export function WhyUs() {
  return (
    <section className="bg-paper-2 py-20 md:py-32" aria-labelledby="why-title">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <Reveal>
          <p className="text-xs uppercase tracking-[0.3em] text-moss">Why travel with us</p>
          <h2 id="why-title" className="mt-4 max-w-2xl font-serif text-4xl leading-tight md:text-6xl">
            Trust is built on the road.
          </h2>
        </Reveal>
        <dl className="mt-14 grid grid-cols-2 gap-y-10 border-y border-line py-10 md:grid-cols-4">
          {stats.map((s, i) => (
            <Reveal key={s.l} delay={i * 0.08}>
              <dt className="order-2 mt-2 text-sm text-stone">{s.l}</dt>
              <dd className="font-serif text-5xl md:text-6xl">{s.v}</dd>
            </Reveal>
          ))}
        </dl>
        <ul className="mt-14 grid gap-10 md:grid-cols-4">
          {pillars.map((p, i) => (
            <Reveal as="li" key={p.t} delay={i * 0.08}>
              <h3 className="font-serif text-xl">{p.t}</h3>
              <p className="mt-3 text-sm leading-relaxed text-stone">{p.d}</p>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
