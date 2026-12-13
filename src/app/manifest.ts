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
    prefer_related_applications: false,
    shortcuts: [
      { name: "Quran", url: "/quran", icons: [{ src: "/icons/rifq-192.png", sizes: "192x192" }] },
      { name: "Prayer times", url: "/worship", icons: [{ src: "/icons/rifq-192.png", sizes: "192x192" }] },
      { name: "Ramadan", url: "/ramadan", icons: [{ src: "/icons/rifq-192.png", sizes: "192x192" }] },
      { name: "About Ramadan", url: "/ramadan/about", icons: [{ src: "/icons/rifq-192.png", sizes: "192x192" }] },
    ],
    screenshots: [
      { src: "/screenshots/wide-home.jpg", sizes: "1280x800", type: "image/jpeg", form_factor: "wide", label: "RIFQ home: Faith Without Barriers" },
      { src: "/screenshots/wide-ramadan.jpg", sizes: "1280x800", type: "image/jpeg", form_factor: "wide", label: "Ramadan dashboard with Suhoor and Iftar times" },
      { src: "/screenshots/narrow-amharic.jpg", sizes: "468x796", type: "image/jpeg", form_factor: "narrow", label: "Amharic dashboard in Simple mode" },
      { src: "/screenshots/narrow-arabic.jpg", sizes: "468x796", type: "image/jpeg", form_factor: "narrow", label: "Quran reader in Arabic" },
    ],
  };
}
