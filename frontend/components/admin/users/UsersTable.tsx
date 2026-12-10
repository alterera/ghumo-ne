"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { Plus } from "lucide-react";
import { Tone } from "@/components/admin/ui";
import { Button } from "@/components/shadcn/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/shadcn/table";
import type { ApiAdminUser } from "@/lib/api/types";
import { roleLabel } from "./roles";

const UserSheet = dynamic(() => import("./UserSheet").then((m) => m.UserSheet), { ssr: false });

const roleTone = { CUSTOMER: "grey", STAFF: "blue", ADMIN: "green" } as const;
const date = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-IN", { dateStyle: "medium" }) : "Never");

export function AddUserButton({ canEdit }: { canEdit: boolean }) {
  const [open, setOpen] = useState(false);
  if (!canEdit) return null;
  return (
    <>
      <Button onClick={() => setOpen(true)}><Plus /> Add user</Button>
      {open && <UserSheet user={null} open={open} onOpenChange={setOpen} canEdit isSelf={false} />}
    </>
  );
}

export function UsersTable({ users, canEdit, selfId }: { users: ApiAdminUser[]; canEdit: boolean; selfId: string }) {
  const [selected, setSelected] = useState<ApiAdminUser | null>(null);
  return (
    <>
      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead>Role</TableHead>
              <TableHead className="hidden sm:table-cell">Status</TableHead>
              <TableHead className="hidden md:table-cell">Bookings</TableHead>
              <TableHead className="hidden lg:table-cell">Last login</TableHead>
              <TableHead className="hidden lg:table-cell">Joined</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((u) => (
              <TableRow
                key={u.id}
                tabIndex={0}
                onClick={() => setSelected(u)}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setSelected(u))}
                className="cursor-pointer"
                aria-label={`Open ${u.name ?? u.phone}`}
              >
                <TableCell>
                  <span className="font-medium">{u.name || "—"}</span>
                  {u.id === selfId && <span className="ml-2 text-xs text-muted-foreground">(you)</span>}
                  <span className="block text-xs text-muted-foreground">+{u.phone}{u.email ? ` · ${u.email}` : ""}</span>
                </TableCell>
                <TableCell><Tone tone={roleTone[u.role]}>{roleLabel[u.role]}</Tone></TableCell>
                <TableCell className="hidden sm:table-cell">
                  {u.isActive ? <Tone tone="green">active</Tone> : <Tone tone="red">disabled</Tone>}
                </TableCell>
                <TableCell className="hidden tabular-nums md:table-cell">{u.bookingsCount}</TableCell>
                <TableCell className="hidden lg:table-cell">{date(u.lastLoginAt)}</TableCell>
                <TableCell className="hidden lg:table-cell">{date(u.createdAt)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {selected && (
        <UserSheet
          key={selected.id}
          user={selected}
          open
          onOpenChange={(o) => !o && setSelected(null)}
          canEdit={canEdit}
          isSelf={selected.id === selfId}
        />
      )}
    </>
  );
}
