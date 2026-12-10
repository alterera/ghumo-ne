/** Public media host: the Cloudflare R2 bucket's custom domain. Never holds credentials. */
export const ASSETS_URL = (process.env.NEXT_PUBLIC_ASSETS_URL ?? "https://assets.ghumone.com").replace(/\/+$/, "");

/** URL of a file we put in the bucket ourselves, e.g. assetUrl("site/hero.jpg"). */
export function assetUrl(path: string): string {
  return `${ASSETS_URL}/${path.replace(/^\/+/, "")}`;
}
