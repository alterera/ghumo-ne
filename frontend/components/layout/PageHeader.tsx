import { Reveal } from "@/components/motion/Reveal";

export function PageHeader({
  eyebrow,
  title,
  intro,
}: {
  eyebrow: string;
  title: string;
  intro?: string;
}) {
  return (
    <header className="mx-auto max-w-7xl px-5 pb-12 pt-32 md:px-8 md:pb-16 md:pt-44">
      <Reveal>
        <p className="text-xs uppercase tracking-[0.3em] text-moss">{eyebrow}</p>
        <h1 className="mt-4 max-w-4xl font-serif text-5xl leading-tight md:text-7xl">{title}</h1>
        {intro && <p className="mt-6 max-w-2xl text-lg leading-relaxed text-stone">{intro}</p>}
      </Reveal>
    </header>
  );
}
