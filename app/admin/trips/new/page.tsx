import { TripForm } from "@/components/admin/TripForm";

export const metadata = { title: "New trip" };

export default function NewTrip() {
  return (
    <>
      <h1 className="font-serif text-4xl">Create a trip</h1>
      <p className="mb-8 mt-2 text-stone">
        Any trip created here renders on the public site with no code changes once saving is connected.
      </p>
      <TripForm />
    </>
  );
}
