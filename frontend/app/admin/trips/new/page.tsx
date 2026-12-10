import { Suspense } from "react";
import { LazyTripForm, TripFormSkeleton } from "@/components/admin/trips/LazyTripForm";
import { PageTitle } from "@/components/admin/ui";
import { getAdminDestinations } from "@/lib/admin";

export const metadata = { title: "New trip" };

async function Form() {
  const destinations = await getAdminDestinations();
  return <LazyTripForm destinations={destinations.map((d) => ({ slug: d.slug, name: d.name }))} />;
}

export default function NewTrip() {
  return (
    <>
      <PageTitle title="Create a trip" description="Save as a draft to review it, or publish it straight to the website." />
      <Suspense fallback={<TripFormSkeleton />}>
        <Form />
      </Suspense>
    </>
  );
}
