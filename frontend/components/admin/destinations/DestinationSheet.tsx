"use client";

import Image from "next/image";
import { useRef, useState, useTransition } from "react";
import { ImagePlus, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { saveDestinationAction, uploadImageAction } from "@/app/actions/admin";
import { Button } from "@/components/shadcn/button";
import { Input } from "@/components/shadcn/input";
import { Label } from "@/components/shadcn/label";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/shadcn/sheet";
import { Switch } from "@/components/shadcn/switch";
import { Textarea } from "@/components/shadcn/textarea";
import type { ApiDestination } from "@/lib/api/types";

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 80);

export function DestinationSheet({
  destination,
  open,
  onOpenChange,
  canEdit,
}: {
  destination: ApiDestination | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  canEdit: boolean;
}) {
  const d = destination;
  const [pending, start] = useTransition();
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [f, setF] = useState({
    name: d?.name ?? "",
    slug: d?.slug ?? "",
    region: d?.region ?? "",
    blurb: d?.blurb ?? "",
    description: d?.description ?? "",
    imageUrl: d?.imageUrl ?? "",
    mapX: d?.map ? String(d.map.x) : "",
    mapY: d?.map ? String(d.map.y) : "",
    sortOrder: String(d?.sortOrder ?? 0),
  });
  const [published, setPublished] = useState(d?.isPublished ?? true);
  const [error, setError] = useState("");
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const value = e.target.value;
    setF((p) => ({ ...p, [k]: value, ...(k === "name" && !d ? { slug: slugify(value) } : {}) }));
  };

  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) return void toast.error("Images must be under 4 MB.");
    setUploading(true);
    const data = new FormData();
    data.set("file", file);
    const res = await uploadImageAction(data);
    setUploading(false);
    if (!res.ok) return void toast.error(res.error);
    setF((p) => ({ ...p, imageUrl: res.data!.url }));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (f.name.trim().length < 2) return setError("Enter a name.");
    if (!f.slug) return setError("Enter a web address.");
    if (!f.region.trim() || !f.blurb.trim() || !f.description.trim()) return setError("Fill in region, short line and description.");
    if (!f.imageUrl) return setError("Upload a photo.");
    start(async () => {
      const res = await saveDestinationAction(d?.id ?? null, {
        name: f.name.trim(),
        slug: f.slug,
        region: f.region.trim(),
        blurb: f.blurb.trim(),
        description: f.description.trim(),
        imageUrl: f.imageUrl,
        mapX: f.mapX ? Number(f.mapX) : undefined,
        mapY: f.mapY ? Number(f.mapY) : undefined,
        sortOrder: Number(f.sortOrder) || 0,
        isPublished: published,
      });
      if (!res.ok) return setError(res.error);
      toast.success(d ? "Destination saved" : "Destination added");
      onOpenChange(false);
    });
  }

  const isPhoto = f.imageUrl && !f.imageUrl.startsWith("tone:");

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <form onSubmit={submit} className="flex min-h-full flex-col">
          <SheetHeader>
            <SheetTitle className="font-serif text-2xl font-normal">{d ? d.name : "New destination"}</SheetTitle>
            <SheetDescription>Shown on the destinations page and the home-page map.</SheetDescription>
          </SheetHeader>
          <fieldset disabled={!canEdit || pending} className="flex-1 space-y-4 px-4">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="relative flex aspect-[16/9] w-full items-center justify-center overflow-hidden rounded-lg border-2 border-dashed text-sm text-muted-foreground hover:border-forest"
            >
              {isPhoto ? (
                <Image src={f.imageUrl} alt="" fill sizes="480px" className="object-cover" />
              ) : (
                <span className="flex flex-col items-center gap-2">
                  {uploading ? <Loader2 className="h-6 w-6 animate-spin" /> : <ImagePlus className="h-6 w-6" />}
                  {f.imageUrl ? "Placeholder in use. Upload a real photo" : "Upload a photo"}
                </span>
              )}
              {isPhoto && <span className="absolute bottom-2 right-2 rounded-full bg-ink/70 px-3 py-1 text-xs text-paper">{uploading ? "Uploading…" : "Change photo"}</span>}
            </button>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" hidden onChange={upload} />
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5"><Label htmlFor="ds-name">Name</Label><Input id="ds-name" value={f.name} onChange={set("name")} /></div>
              <div className="space-y-1.5"><Label htmlFor="ds-slug">Web address</Label><Input id="ds-slug" value={f.slug} onChange={(e) => setF((p) => ({ ...p, slug: slugify(e.target.value) }))} /></div>
              <div className="space-y-1.5"><Label htmlFor="ds-region">Region</Label><Input id="ds-region" placeholder="Meghalaya" value={f.region} onChange={set("region")} /></div>
              <div className="space-y-1.5"><Label htmlFor="ds-sort">Sort order</Label><Input id="ds-sort" type="number" value={f.sortOrder} onChange={set("sortOrder")} /></div>
            </div>
            <div className="space-y-1.5"><Label htmlFor="ds-blurb">Short line</Label><Input id="ds-blurb" maxLength={200} value={f.blurb} onChange={set("blurb")} /></div>
            <div className="space-y-1.5"><Label htmlFor="ds-desc">Description</Label><Textarea id="ds-desc" rows={5} value={f.description} onChange={set("description")} /></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5"><Label htmlFor="ds-x">Map position X (%)</Label><Input id="ds-x" type="number" min={0} max={100} value={f.mapX} onChange={set("mapX")} /></div>
              <div className="space-y-1.5"><Label htmlFor="ds-y">Map position Y (%)</Label><Input id="ds-y" type="number" min={0} max={100} value={f.mapY} onChange={set("mapY")} /></div>
            </div>
            <label className="flex items-center justify-between rounded-md border bg-card p-3 text-sm">
              Show on the website
              <Switch checked={published} onCheckedChange={setPublished} />
            </label>
            {!canEdit && <p className="text-sm text-muted-foreground">Only admins can change destinations.</p>}
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          </fieldset>
          {canEdit && (
            <SheetFooter className="border-t">
              <Button type="submit" disabled={pending || uploading}>{pending && <Loader2 className="animate-spin" />} Save</Button>
            </SheetFooter>
          )}
        </form>
      </SheetContent>
    </Sheet>
  );
}
