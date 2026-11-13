import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { ButtonLink } from "@/components/ui/Button";
import { getSession } from "@/lib/auth";

export const metadata: Metadata = {
  title: "My account",
  robots: { index: false, follow: false },
};

async function Account() {
  const session = await getSession();
  if (!session) redirect("/login?next=/account");
  return (
    <div className="mx-auto max-w-3xl px-5 pb-28 md:px-0">
      <div className="rounded-sm border border-line bg-paper-2 p-6">
        <p className="text-xs uppercase tracking-[0.2em] text-stone">Signed in as</p>
        <p className="mt-1 font-serif text-2xl">+91 {session.phone}</p>
        <div className="mt-4"><LogoutButton /></div>
      </div>
      <h2 className="mt-14 font-serif text-3xl">My bookings</h2>
      <p className="mt-3 text-stone">You have no bookings yet. Your requests will appear here once bookings are connected.</p>
      <ButtonLink href="/trips" className="mt-6">Find a trip</ButtonLink>
    </div>
  );
}

export default function AccountPage() {
  return (
    <>
      <PageHeader eyebrow="Account" title="Your journeys." />
      <Suspense fallback={<div className="h-40" aria-busy />}>
        <Account />
      </Suspense>
    </>
  );
}
