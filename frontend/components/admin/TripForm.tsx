"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Field, inputClass } from "@/components/ui/Field";
import { tripSchema } from "@/lib/types";
import { createTripAction, uploadImageAction } from "@/app/actions/admin";

type Day = { title: string; description: string };
type Dep = { date: string; seats: string };

const lines = (s: string) => s.split("\n").map((l) => l.trim()).filter(Boolean);
const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

const DIFFICULTY = { Easy: "EASY", Moderate: "MODERATE", Challenging: "CHALLENGING" } as const;

export function TripForm({ destinations }: { destinations: { slug: string; name: string }[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [images, setImages] = useState<{ url: string; alt: string }[]>([]);
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState<"DRAFT" | "PUBLISHED">("DRAFT");
  const [f, setF] = useState({
    title: "", tagline: "", summary: "", destination: destinations[0]?.slug ?? "",
    type: "multi", days: "3", nights: "2", difficulty: "Easy", groupSize: "8–16 people",
    price: "", startPoint: "", highlights: "", inclusions: "", exclusions: "",
  });
  const [days, setDays] = useState<Day[]>([{ title: "", description: "" }]);
  const [deps, setDeps] = useState<Dep[]>([{ date: "", seats: "16" }]);
  const [errors, setErrors] = useState<string[]>([]);

  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) return toast.error("Images must be under 4 MB.");
    const data = new FormData();
    data.set("file", file);
    setUploading(true);
    const res = await uploadImageAction(data);
    setUploading(false);
    if (!res.ok) return toast.error(res.error);
    setImages((list) => [...list, { url: res.data!.url, alt: f.title || "Trip photo" }]);
  }

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const nDays = f.type === "day" ? 1 : Number(f.days);
    const candidate = {
      slug: slugify(f.title),
      title: f.title,
      tagline: f.tagline,
      summary: f.summary,
      destinationSlugs: [f.destination],
      type: f.type,
      days: nDays,
      nights: f.type === "day" ? 0 : Number(f.nights),
      difficulty: f.difficulty,
      groupSize: f.groupSize,
      price: Number(f.price),
      startPoint: f.startPoint,
      highlights: lines(f.highlights),
      itinerary: days.map((d, i) => ({ day: i + 1, title: d.title, description: d.description, meals: [] })),
      inclusions: lines(f.inclusions),
      exclusions: lines(f.exclusions),
      departures: deps.filter((d) => d.date).map((d, i) => ({
        id: `new-${i}`, date: d.date, seatsTotal: Number(d.seats), seatsLeft: Number(d.seats),
      })),
      gallery: images.length ? images.map((i) => ({ src: i.url, alt: i.alt })) : [{ src: `tone:${f.destination}`, alt: f.title }],
      faqs: [],
    };
    const res = tripSchema.safeParse(candidate);
    if (!res.success) {
      setErrors(res.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`));
      toast.error("Please fix the highlighted issues");
      return;
    }
    setErrors([]);
    const t = res.data;
    setBusy(true);
    const saved = await createTripAction({
      slug: t.slug,
      title: t.title,
      tagline: t.tagline,
      summary: t.summary,
      type: t.type === "day" ? "DAY" : "MULTI_DAY",
      durationDays: t.days,
      durationNights: t.nights,
      difficulty: DIFFICULTY[t.difficulty],
      groupSize: t.groupSize,
      basePricePaise: Math.round(t.price * 100),
      startPoint: t.startPoint,
      highlights: t.highlights,
      inclusions: t.inclusions,
      exclusions: t.exclusions,
      destinationSlugs: t.destinationSlugs,
      itinerary: t.itinerary.map((d) => ({ dayNumber: d.day, title: d.title, description: d.description, meals: d.meals })),
      images: images.map((i) => ({ url: i.url, alt: i.alt })),
      departures: t.departures.map((d) => ({ startDate: d.date, seatsTotal: d.seatsTotal })),
      status,
    });
    setBusy(false);
    if (!saved.ok) {
      setErrors([saved.error]);
      return toast.error(saved.error);
    }
    toast.success(status === "PUBLISHED" ? "Trip published" : "Draft saved");
    router.push("/admin/trips");
  }

  return (
    <form onSubmit={onSubmit} className="max-w-3xl space-y-8">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Trip title" htmlFor="t-title"><input id="t-title" className={inputClass} value={f.title} onChange={set("title")} /></Field>
        <Field label="Tagline" htmlFor="t-tag"><input id="t-tag" className={inputClass} value={f.tagline} onChange={set("tagline")} /></Field>
      </div>
      <Field label="Summary" htmlFor="t-sum"><textarea id="t-sum" rows={3} className={inputClass} value={f.summary} onChange={set("summary")} /></Field>
      <div className="grid gap-5 sm:grid-cols-3">
        <Field label="Destination" htmlFor="t-dest">
          <select id="t-dest" className={inputClass} value={f.destination} onChange={set("destination")}>
            {destinations.map((d) => <option key={d.slug} value={d.slug}>{d.name}</option>)}
          </select>
        </Field>
        <Field label="Type" htmlFor="t-type">
          <select id="t-type" className={inputClass} value={f.type} onChange={set("type")}>
            <option value="day">Day trip</option>
            <option value="multi">Multi-day</option>
          </select>
        </Field>
        <Field label="Difficulty" htmlFor="t-diff">
          <select id="t-diff" className={inputClass} value={f.difficulty} onChange={set("difficulty")}>
            <option>Easy</option><option>Moderate</option><option>Challenging</option>
          </select>
        </Field>
      </div>
      <div className="grid gap-5 sm:grid-cols-4">
        <Field label="Days" htmlFor="t-days"><input id="t-days" type="number" min={1} disabled={f.type === "day"} className={inputClass} value={f.type === "day" ? "1" : f.days} onChange={set("days")} /></Field>
        <Field label="Nights" htmlFor="t-nights"><input id="t-nights" type="number" min={0} disabled={f.type === "day"} className={inputClass} value={f.type === "day" ? "0" : f.nights} onChange={set("nights")} /></Field>
        <Field label="Price (INR)" htmlFor="t-price"><input id="t-price" type="number" min={1} className={inputClass} value={f.price} onChange={set("price")} /></Field>
        <Field label="Group size" htmlFor="t-group"><input id="t-group" className={inputClass} value={f.groupSize} onChange={set("groupSize")} /></Field>
      </div>
      <Field label="Start point" htmlFor="t-start"><input id="t-start" className={inputClass} value={f.startPoint} onChange={set("startPoint")} /></Field>

      <fieldset className="space-y-3">
        <legend className="font-serif text-2xl">Photos</legend>
        {images.length > 0 && (
          <ul className="grid gap-3 sm:grid-cols-3">
            {images.map((img, i) => (
              <li key={img.url} className="space-y-2 rounded-sm border border-line p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img.url} alt={img.alt} className="aspect-[4/3] w-full rounded-sm object-cover" />
                <input aria-label={`Photo ${i + 1} description`} className={inputClass} value={img.alt} onChange={(e) => setImages(images.map((x, j) => (j === i ? { ...x, alt: e.target.value } : x)))} />
                <button type="button" className="text-sm underline" onClick={() => setImages(images.filter((_, j) => j !== i))}>Remove</button>
              </li>
            ))}
          </ul>
        )}
        <label className="inline-flex cursor-pointer items-center gap-3 text-sm">
          <span className="rounded-full border border-line px-4 py-2 hover:border-ink">{uploading ? "Uploading…" : "Add photo"}</span>
          <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" disabled={uploading} onChange={upload} />
          <span className="text-stone">JPEG, PNG, WebP or AVIF, under 4 MB. The first photo is the cover.</span>
        </label>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="font-serif text-2xl">Itinerary</legend>
        {days.map((d, i) => (
          <div key={i} className="space-y-3 rounded-sm border border-line p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">Day {i + 1}</p>
              {days.length > 1 && (
                <button type="button" className="text-sm underline" onClick={() => setDays(days.filter((_, j) => j !== i))}>Remove</button>
              )}
            </div>
            <input aria-label={`Day ${i + 1} title`} placeholder="Title" className={inputClass} value={d.title} onChange={(e) => setDays(days.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} />
            <textarea aria-label={`Day ${i + 1} description`} placeholder="What happens this day" rows={3} className={inputClass} value={d.description} onChange={(e) => setDays(days.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)))} />
          </div>
        ))}
        <Button type="button" variant="outline" onClick={() => setDays([...days, { title: "", description: "" }])}>Add day</Button>
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-3">
        <Field label="Highlights (one per line)" htmlFor="t-hl"><textarea id="t-hl" rows={5} className={inputClass} value={f.highlights} onChange={set("highlights")} /></Field>
        <Field label="Inclusions (one per line)" htmlFor="t-inc"><textarea id="t-inc" rows={5} className={inputClass} value={f.inclusions} onChange={set("inclusions")} /></Field>
        <Field label="Exclusions (one per line)" htmlFor="t-exc"><textarea id="t-exc" rows={5} className={inputClass} value={f.exclusions} onChange={set("exclusions")} /></Field>
      </div>

      <fieldset className="space-y-3">
        <legend className="font-serif text-2xl">Departures</legend>
        {deps.map((d, i) => (
          <div key={i} className="flex flex-wrap items-end gap-3">
            <Field label="Date" htmlFor={`d-date-${i}`}><input id={`d-date-${i}`} type="date" className={inputClass} value={d.date} onChange={(e) => setDeps(deps.map((x, j) => (j === i ? { ...x, date: e.target.value } : x)))} /></Field>
            <Field label="Seats" htmlFor={`d-seats-${i}`}><input id={`d-seats-${i}`} type="number" min={1} className={inputClass} value={d.seats} onChange={(e) => setDeps(deps.map((x, j) => (j === i ? { ...x, seats: e.target.value } : x)))} /></Field>
            {deps.length > 1 && <button type="button" className="pb-3 text-sm underline" onClick={() => setDeps(deps.filter((_, j) => j !== i))}>Remove</button>}
          </div>
        ))}
        <Button type="button" variant="outline" onClick={() => setDeps([...deps, { date: "", seats: "16" }])}>Add departure</Button>
      </fieldset>

      {errors.length > 0 && (
        <ul role="alert" className="list-disc space-y-1 rounded-sm border border-red-700/30 bg-red-50 p-4 pl-8 text-sm text-red-800">
          {errors.map((e) => <li key={e}>{e}</li>)}
        </ul>
      )}

      <div className="flex flex-wrap items-end gap-4">
        <Field label="Visibility" htmlFor="t-status">
          <select id="t-status" className={inputClass} value={status} onChange={(e) => setStatus(e.target.value as "DRAFT" | "PUBLISHED")}>
            <option value="DRAFT">Draft (hidden)</option>
            <option value="PUBLISHED">Published on website</option>
          </select>
        </Field>
        <Button type="submit" disabled={busy || uploading}>{busy ? "Saving…" : status === "PUBLISHED" ? "Publish trip" : "Save draft"}</Button>
      </div>
    </form>
  );
}
