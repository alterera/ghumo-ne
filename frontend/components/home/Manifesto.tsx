import { ScrollWords } from "@/components/motion/ScrollWords";

export function Manifesto() {
  return (
    <section className="mx-auto max-w-5xl px-5 py-28 md:px-8 md:py-44">
      <p className="mb-8 text-xs uppercase tracking-[0.3em] text-moss">Why we exist</p>
      <ScrollWords
        className="font-serif text-3xl leading-[1.25] text-ink md:text-5xl"
        text="We are a group of friends from the hills and plains of the Northeast. We plan every trip the way we would for our own family: honest about the roads, generous with time, and always travelling together."
      />
    </section>
  );
}
