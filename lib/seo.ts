import type { Metadata } from "next";

export const siteConfig = {
  name: "Ghumo Northeast",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.ghumonone.com",
  description:
    "Small-group trips across Northeast India, Bhutan and Meghalaya. Day trips and multi-day journeys led by local guides.",
  whatsapp: "918287828039",
  phone: "+91 8287 8280 39",
  email: "hello@ghumonone.com",
  address: "Guwahati, Assam, India",
  social: {
    instagram: "https://instagram.com/ghumone",
    facebook: "https://facebook.com/ghumone",
    youtube: "https://youtube.com/@ghumone",
  },
};

export function absoluteUrl(path = "/") {
  return new URL(path, siteConfig.url).toString();
}

export function buildMetadata({
  title,
  description,
  path = "/",
  image,
}: {
  title: string;
  description: string;
  path?: string;
  image?: string;
}): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: path,
      siteName: siteConfig.name,
      type: "website",
      locale: "en_IN",
      ...(image ? { images: [{ url: image }] } : {}),
    },
    twitter: { card: "summary_large_image", title, description },
  };
}
