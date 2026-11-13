"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Field, inputClass } from "@/components/ui/Field";
import { tripSchema } from "@/lib/types";
import { destinations } from "@/lib/data/destinations";

type Day = { title: string; description: string };
type Dep = { date: string; seats: string };

const lines = (s: string) => s.split("\n").map((l) => l.trim()).filter(Boolean);
const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

export function TripForm() {
  const [f, setF] = useState({
    title: "", tagline: "", summary: "", destination: destinations[0].slug,
    type: "multi", days: "3", nights: "2", difficulty: "Easy", groupSize: "8–16 people",
    price: "", startPoint: "", highlights: "", inclusions: "", exclusions: "",
  });
  const [days, setDays] = useState<Day[]>([{ title: "", description: "" }]);
  const [deps, setDeps] = useState<Dep[]>([{ date: "", seats: "16" }]);
  const [errors, setErrors] = useState<string[]>([]);
  const [preview, setPreview] = useState("");

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  function onSubmit(e: React.FormEvent) {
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
      gallery: [{ src: "tone:meghalaya", alt: f.title }],
      faqs: [],
    };
    const res = tripSchema.safeParse(candidate);
    if (!res.success) {
      setErrors(res.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`));
      setPreview("");
      toast.error("Please fix the highlighted issues");
      return;
    }
    setErrors([]);
    setPreview(JSON.stringify(res.data, null, 2));
    toast.success("Valid trip. Not saved: backend not connected yet.");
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

      <Button type="submit">Validate &amp; preview</Button>

      {preview && (
        <pre className="max-h-96 overflow-auto rounded-sm bg-ink p-4 text-xs text-paper">{preview}</pre>
      )}
    </form>
  );
}
