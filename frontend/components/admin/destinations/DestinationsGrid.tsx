"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { Plus } from "lucide-react";
import { Tone } from "@/components/admin/ui";
import { Photo } from "@/components/ui/Photo";
import { Button } from "@/components/shadcn/button";
import type { ApiDestination } from "@/lib/api/types";

const DestinationSheet = dynamic(() => import("./DestinationSheet").then((m) => m.DestinationSheet), { ssr: false });

export function DestinationsGrid({ destinations, canEdit }: { destinations: ApiDestination[]; canEdit: boolean }) {
  const [selected, setSelected] = useState<ApiDestination | "new" | null>(null);
  return (
    <>
      {canEdit && (
        <div className="mb-4 flex justify-end">
          <Button onClick={() => setSelected("new")}><Plus /> New destination</Button>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {destinations.map((d) => (
          <button
            key={d.id}
            type="button"
            onClick={() => setSelected(d)}
            className="overflow-hidden rounded-lg border bg-card text-left transition-colors hover:border-forest/40"
          >
            <Photo src={d.imageUrl} alt={d.name} className="aspect-[16/9]" sizes="(min-width:1024px) 33vw, 50vw" />
            <div className="flex items-start justify-between gap-2 p-4">
              <div>
                <p className="font-medium">{d.name}</p>
                <p className="text-sm text-muted-foreground">{d.region}</p>
              </div>
              {d.isPublished === false ? <Tone tone="grey">hidden</Tone> : <Tone tone="green">live</Tone>}
            </div>
          </button>
        ))}
      </div>
      {selected && (
        <DestinationSheet
          key={selected === "new" ? "new" : selected.id}
          destination={selected === "new" ? null : selected}
          open
          onOpenChange={(o) => !o && setSelected(null)}
          canEdit={canEdit}
        />
      )}
    </>
  );
}
