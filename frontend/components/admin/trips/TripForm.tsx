"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import Image from "next/image";
import { ArrowDown, ArrowUp, ImagePlus, Loader2, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { createTripAction, updateTripAction, uploadImageAction } from "@/app/actions/admin";
import { Button } from "@/components/shadcn/button";
import { Checkbox } from "@/components/shadcn/checkbox";
import { Input } from "@/components/shadcn/input";
import { Label } from "@/components/shadcn/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/shadcn/select";
import { Switch } from "@/components/shadcn/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/shadcn/tabs";
import { Textarea } from "@/components/shadcn/textarea";
import type { ApiAdminTrip } from "@/lib/api/types";
import { cn } from "@/lib/utils";

type Day = { title: string; description: string; meals: string; stay: string };
type Img = { url: string; alt: string };
type Faq = { question: string; answer: string };
type Dep = { date: string; seats: string; price: string };
type Status = "DRAFT" | "PUBLISHED" | "ARCHIVED";

const MAX_UPLOAD = 4 * 1024 * 1024; // Vercel limits Server Action bodies to ~4.5 MB

const lines = (s: string) => s.split("\n").map((l) => l.trim()).filter(Boolean);
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 80);

function Field({ label, htmlFor, hint, className, children }: { label: string; htmlFor?: string; hint?: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function TripForm({
  destinations,
  trip,
}: {
  destinations: { slug: string; name: string }[];
  /** Present when editing. */
  trip?: ApiAdminTrip;
}) {
  const router = useRouter();
  const editing = !!trip;
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<string[]>([]);
  const [uploading, setUploading] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

  const [f, setF] = useState({
    title: trip?.title ?? "",
    slug: trip?.slug ?? "",
    tagline: trip?.tagline ?? "",
    summary: trip?.summary ?? "",
    type: trip?.type ?? "MULTI_DAY",
    days: String(trip?.durationDays ?? 3),
    nights: String(trip?.durationNights ?? 2),
    difficulty: trip?.difficulty ?? "EASY",
    groupSize: trip?.groupSize ?? "8–16 people",
    price: trip ? String(trip.basePricePaise / 100) : "",
    startPoint: trip?.startPoint ?? "",
    highlights: trip?.highlights.join("\n") ?? "",
    inclusions: trip?.inclusions.join("\n") ?? "",
    exclusions: trip?.exclusions.join("\n") ?? "",
    documents: trip?.documents.join("\n") ?? "",
    seoTitle: trip?.seoTitle ?? "",
    seoDescription: trip?.seoDescription ?? "",
  });
  const [slugTouched, setSlugTouched] = useState(editing);
  const [status, setStatus] = useState<Status>(trip?.status ?? "DRAFT");
  const [featured, setFeatured] = useState(trip?.isFeatured ?? false);
  const [destSlugs, setDestSlugs] = useState<string[]>(
    trip?.destinations.map((d) => d.slug) ?? (destinations[0] ? [destinations[0].slug] : []),
  );
  const [days, setDays] = useState<Day[]>(
    trip?.itinerary.map((d) => ({ title: d.title, description: d.description, meals: d.meals.join(", "), stay: d.stay ?? "" })) ?? [
      { title: "", description: "", meals: "", stay: "" },
    ],
  );
  const [images, setImages] = useState<Img[]>(trip?.images ?? []);
  const [faqs, setFaqs] = useState<Faq[]>(trip?.faqs ?? []);
  const [deps, setDeps] = useState<Dep[]>([{ date: "", seats: "16", price: "" }]);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const value = e.target.value;
    setF((p) => ({ ...p, [k]: value, ...(k === "title" && !slugTouched ? { slug: slugify(value) } : {}) }));
  };
  const setValue = (k: keyof typeof f, value: string) => setF((p) => ({ ...p, [k]: value }));
  const update = <T,>(list: T[], i: number, patch: Partial<T>) => list.map((x, j) => (j === i ? { ...x, ...patch } : x));
  const move = <T,>(list: T[], i: number, by: number) => {
    const next = [...list];
    const [item] = next.splice(i, 1);
    next.splice(i + by, 0, item);
    return next;
  };

  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = [...(e.target.files ?? [])];
    e.target.value = "";
    for (const file of files) {
      if (file.size > MAX_UPLOAD) {
        toast.error(`${file.name}: images must be under 4 MB.`);
        continue;
      }
      setUploading((n) => n + 1);
      const data = new FormData();
      data.set("file", file);
      const res = await uploadImageAction(data);
      setUploading((n) => n - 1);
      if (!res.ok) toast.error(`${file.name}: ${res.error}`);
      else setImages((list) => [...list, { url: res.data!.url, alt: f.title || "Trip photo" }]);
    }
  }

  function validate(): string[] {
    const e: string[] = [];
    if (f.title.trim().length < 3) e.push("Title needs at least 3 characters.");
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(f.slug)) e.push("Web address must be lowercase words joined by hyphens.");
    if (f.summary.trim().length < 20) e.push("Summary needs at least 20 characters.");
    if (!destSlugs.length) e.push("Pick at least one destination.");
    if (!(Number(f.price) > 0)) e.push("Enter the price per person.");
    if (!f.startPoint.trim()) e.push("Enter the starting point.");
    days.forEach((d, i) => {
      if (d.title.trim().length < 2) e.push(`Day ${i + 1}: add a title.`);
      if (d.description.trim().length < 10) e.push(`Day ${i + 1}: description needs at least 10 characters.`);
    });
    images.forEach((img, i) => !img.alt.trim() && e.push(`Photo ${i + 1}: add a short description.`));
    faqs.forEach((q, i) => (!q.question.trim() || !q.answer.trim()) && e.push(`FAQ ${i + 1}: fill in both question and answer.`));
    return e;
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const problems = validate();
    setErrors(problems);
    if (problems.length) return void toast.error("Please fix the issues listed above the buttons.");

    const isDay = f.type === "DAY";
    const payload = {
      slug: f.slug,
      title: f.title.trim(),
      tagline: f.tagline.trim(),
      summary: f.summary.trim(),
      type: f.type,
      durationDays: isDay ? 1 : Number(f.days),
      durationNights: isDay ? 0 : Number(f.nights),
      difficulty: f.difficulty,
      groupSize: f.groupSize.trim(),
      basePricePaise: Math.round(Number(f.price) * 100),
      startPoint: f.startPoint.trim(),
      highlights: lines(f.highlights),
      inclusions: lines(f.inclusions),
      exclusions: lines(f.exclusions),
      documents: lines(f.documents),
      isFeatured: featured,
      status,
      seoTitle: f.seoTitle.trim() || undefined,
      seoDescription: f.seoDescription.trim() || undefined,
      destinationSlugs: destSlugs,
      itinerary: days.map((d, i) => ({
        dayNumber: i + 1,
        title: d.title.trim(),
        description: d.description.trim(),
        meals: d.meals.split(",").map((m) => m.trim()).filter(Boolean),
        stay: d.stay.trim() || undefined,
      })),
      images: images.map((i) => ({ url: i.url, alt: i.alt.trim() })),
      faqs: faqs.map((q) => ({ question: q.question.trim(), answer: q.answer.trim() })),
      ...(editing
        ? {}
        : {
            departures: deps
              .filter((d) => d.date)
              .map((d) => ({
                startDate: d.date,
                seatsTotal: Number(d.seats) || 1,
                pricePaise: d.price ? Math.round(Number(d.price) * 100) : undefined,
              })),
          }),
    };

    start(async () => {
      const res = editing ? await updateTripAction(trip.id, trip.slug, payload) : await createTripAction(payload);
      if (!res.ok) {
        setErrors([res.error]);
        return void toast.error(res.error);
      }
      toast.success(editing ? "Trip saved" : status === "PUBLISHED" ? "Trip published" : "Draft saved");
      router.push("/admin/trips");
    });
  }

  return (
    <form onSubmit={submit} className="max-w-4xl">
      <Tabs defaultValue="details">
        <TabsList className="mb-6 flex h-auto w-full flex-wrap justify-start">
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="itinerary">Itinerary ({days.length})</TabsTrigger>
          <TabsTrigger value="photos">Photos ({images.length})</TabsTrigger>
          <TabsTrigger value="extras">Lists, FAQs & SEO</TabsTrigger>
          {!editing && <TabsTrigger value="departures">Departures</TabsTrigger>}
        </TabsList>

        {/* ── Details ───────────────────────────────────────────── */}
        <TabsContent value="details" forceMount className="space-y-6 data-[state=inactive]:hidden">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Trip title" htmlFor="t-title"><Input id="t-title" value={f.title} onChange={set("title")} /></Field>
            <Field label="Web address" htmlFor="t-slug" hint={`ghumone.com/trips/${f.slug || "…"}`}>
              <Input id="t-slug" value={f.slug} onChange={(e) => { setSlugTouched(true); setValue("slug", slugify(e.target.value)); }} />
            </Field>
          </div>
          <Field label="Tagline" htmlFor="t-tag"><Input id="t-tag" value={f.tagline} onChange={set("tagline")} /></Field>
          <Field label="Summary" htmlFor="t-sum"><Textarea id="t-sum" rows={4} value={f.summary} onChange={set("summary")} /></Field>

          <Field label="Destinations" hint="The first one ticked is the main destination.">
            <div className="flex flex-wrap gap-x-6 gap-y-3 rounded-md border bg-card p-4">
              {destinations.map((d) => (
                <label key={d.slug} className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={destSlugs.includes(d.slug)}
                    onCheckedChange={(on) => setDestSlugs((s) => (on ? [...s, d.slug] : s.filter((x) => x !== d.slug)))}
                  />
                  {d.name}
                  {destSlugs[0] === d.slug && <span className="text-xs text-ochre-dark">main</span>}
                </label>
              ))}
            </div>
          </Field>

          <div className="grid gap-5 sm:grid-cols-4">
            <Field label="Type">
              <Select value={f.type} onValueChange={(v) => setValue("type", v)}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="DAY">Day trip</SelectItem>
                  <SelectItem value="MULTI_DAY">Multi-day</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="Days" htmlFor="t-days"><Input id="t-days" type="number" min={1} max={60} disabled={f.type === "DAY"} value={f.type === "DAY" ? "1" : f.days} onChange={set("days")} /></Field>
            <Field label="Nights" htmlFor="t-nights"><Input id="t-nights" type="number" min={0} max={60} disabled={f.type === "DAY"} value={f.type === "DAY" ? "0" : f.nights} onChange={set("nights")} /></Field>
            <Field label="Difficulty">
              <Select value={f.difficulty} onValueChange={(v) => setValue("difficulty", v)}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="EASY">Easy</SelectItem>
                  <SelectItem value="MODERATE">Moderate</SelectItem>
                  <SelectItem value="CHALLENGING">Challenging</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </div>
          <div className="grid gap-5 sm:grid-cols-3">
            <Field label="Price per person (₹)" htmlFor="t-price"><Input id="t-price" type="number" min={1} value={f.price} onChange={set("price")} /></Field>
            <Field label="Group size" htmlFor="t-group"><Input id="t-group" value={f.groupSize} onChange={set("groupSize")} /></Field>
            <Field label="Starts from" htmlFor="t-start"><Input id="t-start" placeholder="Guwahati" value={f.startPoint} onChange={set("startPoint")} /></Field>
          </div>
          <div className="flex flex-wrap items-center gap-8 rounded-md border bg-card p-4">
            <Field label="Status">
              <Select value={status} onValueChange={(v) => setStatus(v as Status)}>
                <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="DRAFT">Draft (hidden)</SelectItem>
                  <SelectItem value="PUBLISHED">Published</SelectItem>
                  {editing && <SelectItem value="ARCHIVED">Archived</SelectItem>}
                </SelectContent>
              </Select>
            </Field>
            <label className="flex items-center gap-3 text-sm">
              <Switch checked={featured} onCheckedChange={setFeatured} />
              Feature on the home page
            </label>
          </div>
        </TabsContent>

        {/* ── Itinerary ─────────────────────────────────────────── */}
        <TabsContent value="itinerary" forceMount className="space-y-4 data-[state=inactive]:hidden">
          {days.map((d, i) => (
            <div key={i} className="space-y-3 rounded-lg border bg-card p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">Day {i + 1}</p>
                <div className="flex gap-1">
                  <Button type="button" variant="ghost" size="icon" disabled={i === 0} onClick={() => setDays(move(days, i, -1))} aria-label="Move up"><ArrowUp /></Button>
                  <Button type="button" variant="ghost" size="icon" disabled={i === days.length - 1} onClick={() => setDays(move(days, i, 1))} aria-label="Move down"><ArrowDown /></Button>
                  <Button type="button" variant="ghost" size="icon" disabled={days.length === 1} onClick={() => setDays(days.filter((_, j) => j !== i))} aria-label={`Remove day ${i + 1}`}><Trash2 /></Button>
                </div>
              </div>
              <Input aria-label={`Day ${i + 1} title`} placeholder="Title, e.g. Guwahati → Shillong" value={d.title} onChange={(e) => setDays(update(days, i, { title: e.target.value }))} />
              <Textarea aria-label={`Day ${i + 1} description`} rows={3} placeholder="What happens on this day" value={d.description} onChange={(e) => setDays(update(days, i, { description: e.target.value }))} />
              <div className="grid gap-3 sm:grid-cols-2">
                <Input aria-label={`Day ${i + 1} meals`} placeholder="Meals, e.g. Breakfast, Dinner" value={d.meals} onChange={(e) => setDays(update(days, i, { meals: e.target.value }))} />
                <Input aria-label={`Day ${i + 1} stay`} placeholder="Stay, e.g. Homestay in Cherrapunji" value={d.stay} onChange={(e) => setDays(update(days, i, { stay: e.target.value }))} />
              </div>
            </div>
          ))}
          <Button type="button" variant="outline" onClick={() => setDays([...days, { title: "", description: "", meals: "", stay: "" }])}>
            <Plus /> Add day
          </Button>
        </TabsContent>

        {/* ── Photos ────────────────────────────────────────────── */}
        <TabsContent value="photos" forceMount className="space-y-4 data-[state=inactive]:hidden">
          <p className="text-sm text-muted-foreground">JPEG, PNG, WebP or AVIF, under 4 MB each. The first photo is the cover.</p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {images.map((img, i) => (
              <div key={img.url} className="overflow-hidden rounded-lg border bg-card">
                <div className="relative aspect-[4/3] bg-muted">
                  <Image src={img.url} alt={img.alt} fill sizes="(min-width:1024px) 300px, 50vw" className="object-cover" />
                  {i === 0 && <span className="absolute left-2 top-2 rounded-full bg-forest px-2 py-0.5 text-xs text-paper">Cover</span>}
                </div>
                <div className="space-y-2 p-3">
                  <Input aria-label={`Photo ${i + 1} description`} placeholder="Describe the photo" value={img.alt} onChange={(e) => setImages(update(images, i, { alt: e.target.value }))} />
                  <div className="flex justify-between">
                    <div className="flex gap-1">
                      <Button type="button" variant="ghost" size="icon" disabled={i === 0} onClick={() => setImages(move(images, i, -1))} aria-label="Move left"><ArrowUp className="-rotate-90" /></Button>
                      <Button type="button" variant="ghost" size="icon" disabled={i === images.length - 1} onClick={() => setImages(move(images, i, 1))} aria-label="Move right"><ArrowDown className="-rotate-90" /></Button>
                    </div>
                    <Button type="button" variant="ghost" size="icon" onClick={() => setImages(images.filter((_, j) => j !== i))} aria-label={`Remove photo ${i + 1}`}><X /></Button>
                  </div>
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading > 0}
              className="flex aspect-[4/3] flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed text-sm text-muted-foreground transition-colors hover:border-forest hover:text-forest disabled:opacity-60"
            >
              {uploading > 0 ? <Loader2 className="h-6 w-6 animate-spin" /> : <ImagePlus className="h-6 w-6" />}
              {uploading > 0 ? `Uploading ${uploading}…` : "Add photos"}
            </button>
          </div>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple hidden onChange={upload} />
        </TabsContent>

        {/* ── Lists, FAQs, SEO ──────────────────────────────────── */}
        <TabsContent value="extras" forceMount className="space-y-6 data-[state=inactive]:hidden">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Highlights" htmlFor="t-hl" hint="One per line"><Textarea id="t-hl" rows={5} value={f.highlights} onChange={set("highlights")} /></Field>
            <Field label="Documents to carry" htmlFor="t-docs" hint="One per line"><Textarea id="t-docs" rows={5} value={f.documents} onChange={set("documents")} /></Field>
            <Field label="Included" htmlFor="t-inc" hint="One per line"><Textarea id="t-inc" rows={5} value={f.inclusions} onChange={set("inclusions")} /></Field>
            <Field label="Not included" htmlFor="t-exc" hint="One per line"><Textarea id="t-exc" rows={5} value={f.exclusions} onChange={set("exclusions")} /></Field>
          </div>

          <div className="space-y-3">
            <Label>FAQs</Label>
            {faqs.map((q, i) => (
              <div key={i} className="space-y-2 rounded-lg border bg-card p-4">
                <div className="flex gap-2">
                  <Input aria-label={`FAQ ${i + 1} question`} placeholder="Question" value={q.question} onChange={(e) => setFaqs(update(faqs, i, { question: e.target.value }))} />
                  <Button type="button" variant="ghost" size="icon" onClick={() => setFaqs(faqs.filter((_, j) => j !== i))} aria-label={`Remove FAQ ${i + 1}`}><Trash2 /></Button>
                </div>
                <Textarea aria-label={`FAQ ${i + 1} answer`} rows={2} placeholder="Answer" value={q.answer} onChange={(e) => setFaqs(update(faqs, i, { answer: e.target.value }))} />
              </div>
            ))}
            <Button type="button" variant="outline" onClick={() => setFaqs([...faqs, { question: "", answer: "" }])}><Plus /> Add FAQ</Button>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="SEO title" htmlFor="t-seot" hint={`${f.seoTitle.length}/70 · leave empty to use the trip title`}>
              <Input id="t-seot" maxLength={70} value={f.seoTitle} onChange={set("seoTitle")} />
            </Field>
            <Field label="SEO description" htmlFor="t-seod" hint={`${f.seoDescription.length}/170`}>
              <Textarea id="t-seod" rows={2} maxLength={170} value={f.seoDescription} onChange={set("seoDescription")} />
            </Field>
          </div>
        </TabsContent>

        {/* ── Departures (new trips only; later via the Departures sheet) ── */}
        {!editing && (
          <TabsContent value="departures" forceMount className="space-y-3 data-[state=inactive]:hidden">
            <p className="text-sm text-muted-foreground">Optional. You can add or change departures later from the trips list.</p>
            {deps.map((d, i) => (
              <div key={i} className="grid items-end gap-3 rounded-lg border bg-card p-4 sm:grid-cols-[1fr_120px_160px_auto]">
                <Field label="Start date" htmlFor={`dep-${i}`}><Input id={`dep-${i}`} type="date" value={d.date} onChange={(e) => setDeps(update(deps, i, { date: e.target.value }))} /></Field>
                <Field label="Seats" htmlFor={`seat-${i}`}><Input id={`seat-${i}`} type="number" min={1} value={d.seats} onChange={(e) => setDeps(update(deps, i, { seats: e.target.value }))} /></Field>
                <Field label="Special price (₹)" htmlFor={`dp-${i}`}><Input id={`dp-${i}`} type="number" min={1} placeholder="Trip price" value={d.price} onChange={(e) => setDeps(update(deps, i, { price: e.target.value }))} /></Field>
                <Button type="button" variant="ghost" size="icon" onClick={() => setDeps(deps.filter((_, j) => j !== i))} aria-label={`Remove departure ${i + 1}`}><Trash2 /></Button>
              </div>
            ))}
            <Button type="button" variant="outline" onClick={() => setDeps([...deps, { date: "", seats: "16", price: "" }])}><Plus /> Add departure</Button>
          </TabsContent>
        )}
      </Tabs>

      {errors.length > 0 && (
        <ul role="alert" className="mt-8 list-disc space-y-1 rounded-md border border-destructive/30 bg-destructive/5 p-4 pl-8 text-sm text-destructive">
          {errors.map((e) => <li key={e}>{e}</li>)}
        </ul>
      )}

      <div className="sticky bottom-0 mt-8 flex flex-wrap gap-3 border-t bg-background/95 py-4 backdrop-blur">
        <Button type="submit" disabled={pending || uploading > 0}>
          {pending && <Loader2 className="animate-spin" />}
          {editing ? "Save changes" : status === "PUBLISHED" ? "Publish trip" : "Save draft"}
        </Button>
        <Button type="button" variant="ghost" onClick={() => router.push("/admin/trips")} disabled={pending}>Cancel</Button>
      </div>
    </form>
  );
}
