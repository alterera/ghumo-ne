import { Parallax } from "@/components/motion/Parallax";
import { Photo } from "@/components/ui/Photo";
import { ButtonLink } from "@/components/ui/Button";
import { assetUrl } from "@/lib/assets";
import { whatsappLink } from "@/lib/whatsapp";

// Hero choreography (CSS, plays once on load): lead headline first, support follows, decoration fades.
const step = (ms: number) => ({ animation: `fade-up 700ms var(--ease-out) ${ms}ms both` });

export function Hero() {
  return (
    <section className="relative flex min-h-[100svh] items-end overflow-hidden bg-forest text-paper">
      <Parallax distance={60} className="absolute inset-0 -top-16 -bottom-16">
        <Photo src={assetUrl("site/hero.jpg")} alt="Misty green hills of Meghalaya at first light" priority className="h-full w-full" />
      </Parallax>
      <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/30 to-ink/40" aria-hidden />

      <div className="relative mx-auto w-full max-w-7xl px-5 pb-16 pt-40 md:px-8 md:pb-24">
        <p style={step(0)} className="text-xs uppercase tracking-[0.3em] text-ochre">
          Small-group travel · Northeast India & Bhutan
        </p>
        <h1
          style={step(100)}
          className="mt-6 max-w-4xl font-serif text-5xl leading-[1.04] tracking-tight md:text-7xl lg:text-8xl"
        >
          The Northeast, the way locals know it.
        </h1>
        <p style={step(240)} className="mt-6 max-w-xl text-lg leading-relaxed text-paper/85">
          Day trips to Bhutan, root bridges in Meghalaya, rhinos at sunrise. Real itineraries,
          honest pricing and guides who live here.
        </p>
        <div style={step(380)} className="mt-10 flex flex-wrap gap-4">
          <ButtonLink href="/trips">Explore trips</ButtonLink>
          <a
            href={whatsappLink("Hi Ghumo Northeast! I'd like to know about upcoming trips.")}
            target="_blank"
            rel="noopener noreferrer"
            className="press inline-flex items-center rounded-full border border-paper/50 px-6 py-3 text-sm font-medium tracking-wide text-paper hover:bg-paper hover:text-ink"
          >
            Chat on WhatsApp
          </a>
        </div>
      </div>
      <div
        style={step(700)}
        className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-[10px] uppercase tracking-[0.3em] text-paper/60 md:flex"
        aria-hidden
      >
        Scroll
        <span className="h-10 w-px bg-paper/40" />
      </div>
    </section>
  );
}
