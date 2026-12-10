import { Suspense } from "react";
import { DestinationsGrid } from "@/components/admin/destinations/DestinationsGrid";
import { PageTitle, StatsSkeleton } from "@/components/admin/ui";
import { getAdminDestinations, requireStaff } from "@/lib/admin";

export const metadata = { title: "Destinations" };

async function Destinations() {
  const [destinations, session] = await Promise.all([getAdminDestinations(), requireStaff()]);
  return <DestinationsGrid destinations={destinations} canEdit={session.role === "ADMIN"} />;
}

export default function AdminDestinations() {
  return (
    <>
      <PageTitle title="Destinations" description="Regions trips are grouped under. Click one to edit it." />
      <Suspense fallback={<StatsSkeleton count={6} />}>
        <Destinations />
      </Suspense>
    </>
  );
}
