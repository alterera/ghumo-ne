import { Suspense } from "react";
import { TripForm } from "@/components/admin/TripForm";
import { getAdminDestinations } from "@/lib/admin";

export const metadata = { title: "New trip" };

async function Form() {
  const destinations = await getAdminDestinations();
  return <TripForm destinations={destinations.map((d) => ({ slug: d.slug, name: d.name }))} />;
}

export default function NewTrip() {
  return (
    <>
      <h1 className="font-serif text-4xl">Create a trip</h1>
      <p className="mb-8 mt-2 text-stone">
        Save as a draft to review it, or publish it straight to the website.
      </p>
      <Suspense fallback={<div className="h-96" aria-busy />}>
        <Form />
      </Suspense>
    </>
  );
}
