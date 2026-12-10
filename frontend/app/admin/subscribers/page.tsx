import { Suspense } from "react";
import { ListFilters } from "@/components/admin/ListFilters";
import { CopyNumbers, SubscriberToggle } from "@/components/admin/RowToggles";
import { AdminPagination, EmptyState, PageTitle, TableSkeleton, Tone, listHref, one } from "@/components/admin/ui";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/shadcn/table";
import { getAdminSubscribers } from "@/lib/admin";

export const metadata = { title: "WhatsApp list" };

const date = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { dateStyle: "medium" });

async function Subscribers({ searchParams }: { searchParams: PageProps<"/admin/subscribers">["searchParams"] }) {
  const sp = await searchParams;
  const current = { q: one(sp.q), active: one(sp.active) ?? "true" };
  const page = Math.max(1, Number(one(sp.page) ?? 1) || 1);
  const { data, meta } = await getAdminSubscribers({ search: current.q, active: current.active === "all" ? undefined : current.active, page });
  const active = data.filter((s) => !s.unsubscribedAt).map((s) => s.phone);

  return (
    <>
      <div className="mb-4 flex justify-end"><CopyNumbers phones={active} /></div>
      {data.length === 0 ? (
        <EmptyState>No subscribers yet. They come from the “Get new trips on WhatsApp” pop-up on the website.</EmptyState>
      ) : (
        <div className="rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Number</TableHead>
                <TableHead className="hidden sm:table-cell">Source</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden md:table-cell">Opted in</TableHead>
                <TableHead className="text-right"><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((s) => (
                <TableRow key={s.id}>
                  <TableCell>
                    <a href={`https://wa.me/${s.phone}`} target="_blank" rel="noopener noreferrer" className="font-medium hover:underline">+{s.phone}</a>
                    {s.name && <span className="block text-xs text-muted-foreground">{s.name}</span>}
                  </TableCell>
                  <TableCell className="hidden capitalize sm:table-cell">{s.source}</TableCell>
                  <TableCell>{s.unsubscribedAt ? <Tone tone="grey">unsubscribed</Tone> : <Tone tone="green">subscribed</Tone>}</TableCell>
                  <TableCell className="hidden md:table-cell">{date(s.consentAt)}</TableCell>
                  <TableCell className="text-right"><SubscriberToggle id={s.id} subscribed={!s.unsubscribedAt} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      <AdminPagination
        page={meta.page}
        totalPages={meta.totalPages}
        total={meta.total}
        noun="subscriber"
        href={(p) => listHref("/admin/subscribers", current, { page: p })}
      />
    </>
  );
}

export default function AdminSubscribers(props: PageProps<"/admin/subscribers">) {
  return (
    <>
      <PageTitle
        title="WhatsApp list"
        description="People who asked for trip updates. Respect the promise: no spam, and honour every STOP."
      />
      <Suspense fallback={<div className="mb-4 h-9" />}>
        <ListFilters
          searchPlaceholder="Number or name"
          filters={[{ name: "active", label: "Statuses", allLabel: "Subscribed", options: [{ value: "false", label: "Unsubscribed" }, { value: "all", label: "Everyone" }] }]}
        />
      </Suspense>
      <Suspense fallback={<TableSkeleton cols={4} />}>
        <Subscribers searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
