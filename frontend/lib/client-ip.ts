import "server-only";
import { headers } from "next/headers";

/**
 * The visitor's IP, for forwarding to the API so its rate limits apply per visitor.
 * Vercel overwrites x-forwarded-for / x-real-ip with the real client address, so they
 * cannot be spoofed by the browser there. Only call from Server Actions / request code.
 */
export async function getClientIp(): Promise<string | undefined> {
  const h = await headers();
  return h.get("x-real-ip")?.trim() || h.get("x-forwarded-for")?.split(",")[0]?.trim() || undefined;
}
