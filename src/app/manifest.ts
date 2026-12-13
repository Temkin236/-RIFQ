import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "RIFQ — Faith Without Barriers",
    short_name: "RIFQ",
    description: "An adaptive, multilingual and accessible Islamic companion: Quran, worship, learning and community. Created and maintained by Temkin236.",
    id: "/",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    background_color: "#071d19",
    theme_color: "#073f35",
    lang: "en",
    dir: "auto",
    categories: ["education", "lifestyle", "books"],
    icons: [
      { src: "/icons/rifq.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icons/rifq-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/rifq-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/rifq-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Quran", url: "/quran" },
      { name: "Prayer times", url: "/worship" },
      { name: "Tasbih", url: "/worship/tasbih" },
    ],
  };
}
