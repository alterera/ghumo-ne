import { Reveal } from "@/components/motion/Reveal";
import { getTestimonials } from "@/lib/trips";

// NOTE: placeholder testimonials. Replace with real traveller quotes.
export async function Voices() {
  const items = await getTestimonials();
  return (
    <section className="mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-32" aria-labelledby="voices-title">
      <Reveal>
        <p className="text-xs uppercase tracking-[0.3em] text-moss">Traveller voices</p>
        <h2 id="voices-title" className="mt-4 font-serif text-4xl md:text-6xl">
          In their words.
        </h2>
      </Reveal>
      <div className="mt-12 grid gap-8 md:grid-cols-3">
        {items.map((t, i) => (
          <Reveal key={t.name} delay={i * 0.1}>
            <figure className="h-full border-t-2 border-ochre pt-6">
              <blockquote className="font-serif text-xl leading-relaxed">“{t.quote}”</blockquote>
              <figcaption className="mt-6 text-sm">
                <span className="font-medium">{t.name}</span>
                <span className="text-stone"> · {t.from}</span>
                <span className="mt-1 block text-stone">{t.trip}</span>
              </figcaption>
            </figure>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
