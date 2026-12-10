"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/shadcn/skeleton";

/** The trip editor is the heaviest admin screen: load its code only on the pages that use it. */
export const LazyTripForm = dynamic(() => import("./TripForm").then((m) => m.TripForm), {
  ssr: false,
  loading: () => <TripFormSkeleton />,
});

export function TripFormSkeleton() {
  return (
    <div className="max-w-4xl space-y-6" aria-busy aria-label="Loading form">
      <Skeleton className="h-9 w-full max-w-lg" />
      <div className="grid gap-5 sm:grid-cols-2">
        <Skeleton className="h-16" />
        <Skeleton className="h-16" />
      </div>
      <Skeleton className="h-16" />
      <Skeleton className="h-28" />
      <Skeleton className="h-20" />
    </div>
  );
}
