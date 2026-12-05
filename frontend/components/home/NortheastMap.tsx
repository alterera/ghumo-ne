import Link from "next/link";
import { Reveal } from "@/components/motion/Reveal";
import { getDestinations } from "@/lib/trips";

export async function NortheastMap() {
  const destinations = await getDestinations();
  return (
    <section className="mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-32" aria-labelledby="map-title">
      <div className="grid items-center gap-12 md:grid-cols-2">
        <Reveal>
          <p className="text-xs uppercase tracking-[0.3em] text-moss">Where we go</p>
          <h2 id="map-title" className="mt-4 font-serif text-4xl leading-tight md:text-6xl">
            Seven sisters, one kingdom, many roads.
          </h2>
          <p className="mt-6 max-w-md leading-relaxed text-stone">
            We run trips in places we know by heart, from the border crossings of Bhutan to the
            ridges of Arunachal. Pick a destination to see what is on.
          </p>
          <ul className="mt-8 grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
            {destinations.map((d) => (
              <li key={d.slug}>
                <Link
                  href={`/destinations/${d.slug}`}
                  className="group inline-flex items-center gap-2 transition-colors hover:text-ochre-dark"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-ochre" />
                  {d.name}
                </Link>
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal delay={0.1}>
          <div className="relative aspect-[5/4] w-full rounded-sm bg-forest">
            <svg viewBox="0 0 100 80" className="absolute inset-0 h-full w-full" aria-hidden>
              <path
                d="M6 30 C10 18 22 14 34 18 C44 12 58 14 70 18 C82 16 92 22 94 34 C88 44 84 56 72 66 C60 72 52 62 42 66 C30 70 18 60 14 48 C10 42 6 38 6 30Z"
                fill="#2c5240"
                stroke="#b8863b"
                strokeOpacity="0.5"
                strokeWidth="0.3"
                strokeDasharray="1 1"
              />
            </svg>
            {destinations.map((d) => (
              <Link
                key={d.slug}
                href={`/destinations/${d.slug}`}
                aria-label={`${d.name}: ${d.blurb}`}
                style={{ left: `${d.map.x}%`, top: `${d.map.y}%` }}
                className="group absolute -translate-x-1/2 -translate-y-1/2 p-3"
              >
                <span className="relative flex h-3 w-3">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ochre opacity-60 motion-reduce:hidden" />
                  <span className="relative inline-flex h-3 w-3 rounded-full bg-ochre" />
                </span>
                <span className="pointer-events-none absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap rounded bg-paper px-2 py-1 text-[11px] text-ink opacity-90 md:opacity-0 md:transition-opacity md:duration-200 md:group-hover:opacity-100 md:group-focus-visible:opacity-100">
                  {d.name}
                </span>
              </Link>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
