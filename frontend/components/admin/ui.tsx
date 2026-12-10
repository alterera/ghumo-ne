import { Inbox } from "lucide-react";
import { Badge } from "@/components/shadcn/badge";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/shadcn/pagination";
import { Skeleton } from "@/components/shadcn/skeleton";
import { cn } from "@/lib/utils";

export function PageTitle({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-serif text-3xl md:text-4xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/** Page links that keep the current filters. `href(page)` builds each URL. */
export function AdminPagination({
  page,
  totalPages,
  total,
  noun,
  plural = `${noun}s`,
  href,
}: {
  page: number;
  totalPages: number;
  total: number;
  noun: string;
  plural?: string;
  href: (page: number) => string;
}) {
  if (total === 0) return null;
  const pages = new Set([1, totalPages, page - 1, page, page + 1].filter((p) => p >= 1 && p <= totalPages));
  const sorted = [...pages].sort((a, b) => a - b);
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-muted-foreground">
        {total} {total === 1 ? noun : plural} · page {page} of {totalPages}
      </p>
      {totalPages > 1 && (
        <Pagination className="mx-0 w-auto">
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                href={href(Math.max(1, page - 1))}
                aria-disabled={page <= 1}
                className={cn(page <= 1 && "pointer-events-none opacity-40")}
              />
            </PaginationItem>
            {sorted.map((p, i) => (
              <PaginationItem key={p}>
                {i > 0 && sorted[i - 1] !== p - 1 && <PaginationEllipsis />}
                <PaginationLink href={href(p)} isActive={p === page}>
                  {p}
                </PaginationLink>
              </PaginationItem>
            ))}
            <PaginationItem>
              <PaginationNext
                href={href(Math.min(totalPages, page + 1))}
                aria-disabled={page >= totalPages}
                className={cn(page >= totalPages && "pointer-events-none opacity-40")}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      )}
    </div>
  );
}

/** Builds a list URL from the current params plus changes; empty values are dropped. */
export function listHref(base: string, current: Record<string, string | undefined>, patch: Record<string, string | number | undefined>) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...current, ...patch })) {
    if (v !== undefined && v !== "" && !(k === "page" && String(v) === "1")) qs.set(k, String(v));
  }
  return qs.size ? `${base}?${qs}` : base;
}

export function one(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] : v;
}

export function EmptyState({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed py-14 text-center text-sm text-muted-foreground">
      <Inbox className="h-6 w-6" aria-hidden />
      {children}
    </div>
  );
}

export function TableSkeleton({ rows = 8, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="overflow-hidden rounded-lg border bg-card" aria-busy aria-label="Loading">
      <div className="flex gap-4 border-b p-4">
        {Array.from({ length: cols }).map((_, i) => (
          <Skeleton key={i} className="h-3 flex-1" />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex gap-4 border-b p-4 last:border-0">
          {Array.from({ length: cols }).map((_, c) => (
            <Skeleton key={c} className="h-4 flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}

export function StatsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} className="h-28 rounded-lg" />
      ))}
    </div>
  );
}

const tones = {
  green: "bg-moss/15 text-forest",
  amber: "bg-ochre/15 text-ochre-dark",
  grey: "bg-muted text-muted-foreground",
  red: "bg-destructive/10 text-destructive",
  blue: "bg-sky-100 text-sky-800",
} as const;

export function Tone({ tone, children }: { tone: keyof typeof tones; children: React.ReactNode }) {
  return (
    <Badge variant="secondary" className={cn("font-medium", tones[tone])}>
      {children}
    </Badge>
  );
}

export const bookingTone = {
  PENDING: "amber",
  CONFIRMED: "green",
  COMPLETED: "blue",
  CANCELLED: "grey",
  EXPIRED: "grey",
} as const;

export const tripTone = { DRAFT: "amber", PUBLISHED: "green", ARCHIVED: "grey" } as const;
