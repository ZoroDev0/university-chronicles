import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "LawLoop",
    short_name: "LawLoop",
    description: "Evidence-backed answers from your agreements.",
    start_url: "/app",
    display: "standalone",
    background_color: "#f7f5f0",
    theme_color: "#15161a",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
