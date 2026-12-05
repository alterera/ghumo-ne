import { Reveal } from "@/components/motion/Reveal";
import { Photo } from "@/components/ui/Photo";
import { ButtonLink } from "@/components/ui/Button";
import { whatsappLink } from "@/lib/whatsapp";

export function FinalCta() {
  return (
    <section className="relative overflow-hidden bg-ink text-paper">
      <Photo src="tone:sikkim" alt="" className="absolute inset-0 h-full w-full opacity-40" />
      <div className="relative mx-auto max-w-4xl px-5 py-28 text-center md:px-8 md:py-40">
        <Reveal>
          <h2 className="font-serif text-4xl leading-tight md:text-7xl">Your seat is waiting.</h2>
          <p className="mx-auto mt-6 max-w-xl text-paper/80">
            Tell us where you want to go and when. We will tell you honestly what is possible.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <ButtonLink href="/trips">Browse trips</ButtonLink>
            <a
              href={whatsappLink("Hi Ghumo Northeast! I'd like help planning a trip.")}
              target="_blank"
              rel="noopener noreferrer"
              className="press inline-flex items-center rounded-full border border-paper/50 px-6 py-3 text-sm font-medium hover:bg-paper hover:text-ink"
            >
              Talk to us on WhatsApp
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
