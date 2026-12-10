import { Suspense } from "react";
import { ListFilters } from "@/components/admin/ListFilters";
import { AddUserButton, UsersTable } from "@/components/admin/users/UsersTable";
import { AdminPagination, EmptyState, PageTitle, TableSkeleton, listHref, one } from "@/components/admin/ui";
import { getAdminUsers, requireStaff } from "@/lib/admin";

export const metadata = { title: "Users" };

async function Users({ searchParams }: { searchParams: PageProps<"/admin/users">["searchParams"] }) {
  const [sp, session] = await Promise.all([searchParams, requireStaff()]);
  const current = { q: one(sp.q), role: one(sp.role), active: one(sp.active) };
  const page = Math.max(1, Number(one(sp.page) ?? 1) || 1);
  const { data, meta } = await getAdminUsers({ search: current.q, role: current.role, active: current.active, page });
  if (data.length === 0) return <EmptyState>No users match these filters.</EmptyState>;
  return (
    <>
      <UsersTable users={data} canEdit={session.role === "ADMIN"} selfId={session.userId} />
      <AdminPagination
        page={meta.page}
        totalPages={meta.totalPages}
        total={meta.total}
        noun="user"
        href={(p) => listHref("/admin/users", current, { page: p })}
      />
    </>
  );
}

async function AddUser() {
  const session = await requireStaff();
  return <AddUserButton canEdit={session.role === "ADMIN"} />;
}

export default function AdminUsers(props: PageProps<"/admin/users">) {
  return (
    <>
      <PageTitle
        title="Users"
        description="Customers and team members. Click a row to view or edit."
        actions={<Suspense fallback={null}><AddUser /></Suspense>}
      />
      <Suspense fallback={<div className="mb-4 h-9" />}>
        <ListFilters
          searchPlaceholder="Name, phone or email"
          filters={[
            { name: "role", label: "Roles", options: [{ value: "CUSTOMER", label: "Customers" }, { value: "STAFF", label: "Staff" }, { value: "ADMIN", label: "Admins" }] },
            { name: "active", label: "Statuses", options: [{ value: "true", label: "Active" }, { value: "false", label: "Disabled" }] },
          ]}
        />
      </Suspense>
      <Suspense fallback={<TableSkeleton cols={5} />}>
        <Users searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
