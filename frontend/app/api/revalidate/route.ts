import { revalidateTag } from "next/cache";
import { timingSafeEqual } from "node:crypto";

/**
 * Called by the API after trips, departures, destinations or testimonials change
 * (see backend RevalidationService). Body: { "tags": ["trips", "trip:<slug>"] }.
 */
export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET;
  const given = request.headers.get("x-revalidate-secret") ?? "";
  if (!secret || given.length !== secret.length || !timingSafeEqual(Buffer.from(given), Buffer.from(secret))) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as { tags?: unknown } | null;
  const tags = Array.isArray(body?.tags)
    ? body.tags.filter((t): t is string => typeof t === "string" && /^[a-z]+(:[a-z0-9-]+)?$/.test(t)).slice(0, 50)
    : [];
  if (tags.length === 0) return Response.json({ error: "No valid tags" }, { status: 400 });

  for (const tag of tags) revalidateTag(tag, "max");
  return Response.json({ revalidated: tags });
}
