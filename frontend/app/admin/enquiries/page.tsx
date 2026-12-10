import { Suspense } from "react";
import Link from "next/link";
import { ListFilters } from "@/components/admin/ListFilters";
import { EnquiryStatusSelect } from "@/components/admin/RowToggles";
import { AdminPagination, EmptyState, PageTitle, TableSkeleton, listHref, one } from "@/components/admin/ui";
import { getAdminEnquiries } from "@/lib/admin";

export const metadata = { title: "Enquiries" };

async function Enquiries({ searchParams }: { searchParams: PageProps<"/admin/enquiries">["searchParams"] }) {
  const sp = await searchParams;
  const current = { status: one(sp.status) };
  const page = Math.max(1, Number(one(sp.page) ?? 1) || 1);
  const { data, meta } = await getAdminEnquiries({ status: current.status, page });
  if (data.length === 0) return <EmptyState>No enquiries here.</EmptyState>;
  return (
    <>
      <ul className="space-y-3">
        {data.map((e) => (
          <li key={e.id} className="rounded-lg border bg-card p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-medium">{e.name}</p>
                <p className="text-sm text-muted-foreground">
                  <a href={`https://wa.me/${e.phone}`} target="_blank" rel="noopener noreferrer" className="hover:underline">+{e.phone}</a>
                  {e.email ? ` · ${e.email}` : ""} · {new Date(e.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                </p>
                {e.trip && <Link href={`/trips/${e.trip.slug}`} className="text-sm underline underline-offset-4">{e.trip.title}</Link>}
              </div>
              <EnquiryStatusSelect id={e.id} status={e.status} />
            </div>
            <p className="mt-3 whitespace-pre-line text-sm">{e.message}</p>
          </li>
        ))}
      </ul>
      <AdminPagination
        page={meta.page}
        totalPages={meta.totalPages}
        total={meta.total}
        noun="enquiry"
        plural="enquiries"
        href={(p) => listHref("/admin/enquiries", current, { page: p })}
      />
    </>
  );
}

export default function AdminEnquiries(props: PageProps<"/admin/enquiries">) {
  return (
    <>
      <PageTitle title="Enquiries" description="Messages from the contact form." />
      <Suspense fallback={<div className="mb-4 h-9" />}>
        <ListFilters
          filters={[{ name: "status", label: "Statuses", options: [{ value: "NEW", label: "New" }, { value: "CONTACTED", label: "Contacted" }, { value: "CLOSED", label: "Closed" }] }]}
        />
      </Suspense>
      <Suspense fallback={<TableSkeleton cols={3} rows={5} />}>
        <Enquiries searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
