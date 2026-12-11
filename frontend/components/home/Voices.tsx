import { MapPin, Quote } from "lucide-react";
import { Reveal } from "@/components/motion/Reveal";
import { Avatar, AvatarFallback } from "@/components/shadcn/avatar";
import { Badge } from "@/components/shadcn/badge";
import { Card, CardContent, CardFooter } from "@/components/shadcn/card";
import { cn } from "@/lib/utils";
import { getTestimonials } from "@/lib/trips";
import type { Testimonial } from "@/lib/types";

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

function VoiceCard({ t, featured = false }: { t: Testimonial; featured?: boolean }) {
  return (
    <Card
      className={cn(
        "gap-5 rounded-2xl border-0 py-7 shadow-none transition-transform duration-300 ease-[var(--ease-out)] hover:-translate-y-1",
        featured ? "bg-ochre text-white" : "bg-paper text-ink",
      )}
    >
      <CardContent className="px-7">
        <Quote
          className={cn("size-8 -scale-x-100", featured ? "text-white/40" : "text-ochre/50")}
          aria-hidden
          strokeWidth={1.5}
        />
        <blockquote
          className={cn("mt-4 leading-relaxed", featured ? "text-xl font-medium md:text-2xl md:leading-snug" : "text-base")}
        >
          {t.quote}
        </blockquote>
      </CardContent>
      <CardFooter className="mt-auto flex-wrap gap-3 px-7">
        <Avatar size="lg">
          <AvatarFallback
            className={cn("text-sm font-semibold", featured ? "bg-white/20 text-white" : "bg-forest text-paper")}
          >
            {initials(t.name)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{t.name}</p>
          <p className={cn("flex items-center gap-1 text-xs", featured ? "text-white/75" : "text-stone")}>
            <MapPin className="size-3" aria-hidden /> {t.from}
          </p>
        </div>
        <Badge
          variant="outline"
          className={cn("max-w-full truncate", featured ? "border-white/30 text-white" : "border-line bg-paper-2 text-moss")}
        >
          {t.trip}
        </Badge>
      </CardFooter>
    </Card>
  );
}

export async function Voices() {
  const items = await getTestimonials();
  if (items.length === 0) return null;
  return (
    <section className="bg-forest py-20 text-paper md:py-32" aria-labelledby="voices-title">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <Reveal>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-ochre">Traveller voices</p>
            <h2 id="voices-title" className="mt-4 max-w-xl font-serif text-4xl leading-tight md:text-6xl">
              In their words.
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="max-w-sm text-paper/70">
              Small groups, local guides and long evenings around the fire. Here is what travellers took home.
            </p>
          </Reveal>
        </div>
        {/* Masonry: quotes of different lengths pack without gaps. */}
        <div className="mt-14 columns-1 gap-5 md:columns-2 lg:columns-3">
          {items.map((t, i) => (
            <Reveal key={`${t.name}-${i}`} delay={Math.min(i, 5) * 0.08} className="mb-5 break-inside-avoid">
              <VoiceCard t={t} featured={i === 0} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
