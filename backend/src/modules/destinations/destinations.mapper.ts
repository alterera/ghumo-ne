import type { Destination } from '../../generated/prisma/client.js';

export interface DestinationView {
  id: string;
  slug: string;
  name: string;
  region: string;
  blurb: string;
  description: string;
  imageUrl: string;
  map: { x: number; y: number } | null;
  sortOrder: number;
  isPublished: boolean;
}

export function toDestinationView(d: Destination): DestinationView {
  return {
    id: d.id,
    slug: d.slug,
    name: d.name,
    region: d.region,
    blurb: d.blurb,
    description: d.description,
    imageUrl: d.imageUrl,
    map: d.mapX != null && d.mapY != null ? { x: d.mapX, y: d.mapY } : null,
    sortOrder: d.sortOrder,
    isPublished: d.isPublished,
  };
}
