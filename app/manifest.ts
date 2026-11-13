import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Ghumo Northeast",
    short_name: "Ghumo NE",
    description: "Small-group trips across Northeast India and Bhutan.",
    start_url: "/",
    display: "standalone",
    background_color: "#f5f1e8",
    theme_color: "#1f3d2f",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
