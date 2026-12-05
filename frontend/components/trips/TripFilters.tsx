import Link from "next/link";
import type { TripFilters as Filters } from "@/lib/trips";
import type { Destination } from "@/lib/types";

function href(current: Filters, patch: Partial<Filters>) {
  const merged = { ...current, ...patch };
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(merged)) if (v) qs.set(k, v);
  const s = qs.toString();
  return s ? `/trips?${s}` : "/trips";
}

function Chip({ to, active, children }: { to: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={to}
      scroll={false}
      aria-current={active ? "true" : undefined}
      className={`press rounded-full border px-4 py-2 text-sm ${
        active ? "border-forest bg-forest text-paper" : "border-line text-ink hover:border-ink"
      }`}
    >
      {children}
    </Link>
  );
}

export function TripFilters({ current, destinations }: { current: Filters; destinations: Destination[] }) {
  const hasAny = Object.values(current).some(Boolean);
  return (
    <div className="space-y-5" role="group" aria-label="Filter trips">
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-2 text-xs uppercase tracking-[0.2em] text-stone">Length</span>
        <Chip to={href(current, { type: undefined })} active={!current.type}>Any</Chip>
        <Chip to={href(current, { type: "day" })} active={current.type === "day"}>Day trips</Chip>
        <Chip to={href(current, { type: "multi" })} active={current.type === "multi"}>Multi-day</Chip>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-2 text-xs uppercase tracking-[0.2em] text-stone">Where</span>
        <Chip to={href(current, { destination: undefined })} active={!current.destination}>All</Chip>
        {destinations.map((d) => (
          <Chip key={d.slug} to={href(current, { destination: d.slug })} active={current.destination === d.slug}>
            {d.name}
          </Chip>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-2 text-xs uppercase tracking-[0.2em] text-stone">Level</span>
        {["Easy", "Moderate", "Challenging"].map((l) => (
          <Chip key={l} to={href(current, { difficulty: current.difficulty === l ? undefined : l })} active={current.difficulty === l}>
            {l}
          </Chip>
        ))}
        {hasAny && (
          <Link href="/trips" className="ml-2 text-sm underline underline-offset-4">
            Clear filters
          </Link>
        )}
      </div>
    </div>
  );
}
