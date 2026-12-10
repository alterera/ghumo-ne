import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { LazyTripForm, TripFormSkeleton } from "@/components/admin/trips/LazyTripForm";
import { PageTitle, Tone, tripTone } from "@/components/admin/ui";
import { Button } from "@/components/shadcn/button";
import { getAdminDestinations, getAdminTrip } from "@/lib/admin";
import { ApiError } from "@/lib/api/client";

export const metadata = { title: "Edit trip" };

async function Editor({ params }: { params: PageProps<"/admin/trips/[id]/edit">["params"] }) {
  const { id } = await params;
  const [trip, destinations] = await Promise.all([
    getAdminTrip(id).catch((err) => {
      if (err instanceof ApiError && (err.status === 404 || err.status === 400)) notFound();
      throw err;
    }),
    getAdminDestinations(),
  ]);
  return (
    <>
      <PageTitle
        title={trip.title}
        description="Changes go live as soon as you save a published trip."
        actions={
          <>
            <Tone tone={tripTone[trip.status]}>{trip.status.toLowerCase()}</Tone>
            {trip.status === "PUBLISHED" && (
              <Button asChild variant="outline" size="sm">
                <Link href={`/trips/${trip.slug}`} target="_blank"><ExternalLink /> View on website</Link>
              </Button>
            )}
          </>
        }
      />
      <LazyTripForm trip={trip} destinations={destinations.map((d) => ({ slug: d.slug, name: d.name }))} />
    </>
  );
}

export default function EditTrip(props: PageProps<"/admin/trips/[id]/edit">) {
  return (
    <>
      <p className="mb-4 text-sm"><Link href="/admin/trips" className="text-muted-foreground hover:underline">← All trips</Link></p>
      <Suspense fallback={<TripFormSkeleton />}>
        <Editor params={props.params} />
      </Suspense>
    </>
  );
}
