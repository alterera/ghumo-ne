import { Skeleton } from "@/components/shadcn/skeleton";
import { TableSkeleton } from "@/components/admin/ui";

export default function AdminLoading() {
  return (
    <div aria-busy aria-label="Loading">
      <Skeleton className="mb-6 h-10 w-56" />
      <TableSkeleton />
    </div>
  );
}
