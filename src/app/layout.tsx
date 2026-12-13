import type { Metadata, Viewport } from "next";
import { Amiri_Quran, Fraunces, Inter, Noto_Naskh_Arabic, Noto_Sans_Ethiopic } from "next/font/google";
import { Announcer } from "@/components/a11y/announcer";
import { SkipLink } from "@/components/layout/skip-link";
import { PrefsSync } from "@/components/layout/prefs-sync";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { PREFS_SCRIPT } from "@/lib/prefs/script";
import { SyncEngine } from "@/lib/sync/engine";
import { GardenCelebration } from "@/components/garden/celebration";
import { NoorReward } from "@/components/ramadan/noor-reward";
import { RamadanLayer } from "@/components/ramadan/ramadan-layer";
import { OfflineBanner } from "@/components/offline/offline-banner";
import { ServiceWorkerRegister } from "@/components/offline/sw-register";
import { PRODUCT } from "@/lib/identity";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", display: "swap", axes: ["opsz"] });
const amiriQuran = Amiri_Quran({ subsets: ["arabic"], weight: "400", variable: "--font-amiri-quran", display: "swap" });
const naskh = Noto_Naskh_Arabic({ subsets: ["arabic"], variable: "--font-naskh", display: "swap", preload: false });
const ethiopic = Noto_Sans_Ethiopic({ subsets: ["ethiopic"], variable: "--font-ethiopic", display: "swap", preload: false });

export const metadata: Metadata = {
  title: { default: "RIFQ — Faith Without Barriers", template: "%s · RIFQ" },
  description:
    "RIFQ (رِفْق) is an adaptive, multilingual Islamic companion that makes the Quran, learning and worship accessible to Muslims of every ability.",
  applicationName: "RIFQ",
  authors: [{ name: PRODUCT.maintainer, url: PRODUCT.maintainerUrl }],
  creator: PRODUCT.maintainer,
  publisher: PRODUCT.maintainer,
  appleWebApp: { capable: true, title: "RIFQ", statusBarStyle: "black-translucent" },
  icons: { icon: "/icons/rifq.svg", apple: "/icons/rifq-192.png" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8f5ec" },
    { media: "(prefers-color-scheme: dark)", color: "#071d19" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      dir="ltr"
      suppressHydrationWarning
      className={`${inter.variable} ${fraunces.variable} ${amiriQuran.variable} ${naskh.variable} ${ethiopic.variable} h-full antialiased`}
    >
      <head>
        {/* Applies saved language direction, theme, contrast and text scale before first paint. */}
        <script dangerouslySetInnerHTML={{ __html: PREFS_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">
        <div className="ambient" aria-hidden="true" />
        <PrefsSync />
        <SyncEngine />
        <SkipLink />
        <SiteHeader />
        <OfflineBanner />
        <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
          {children}
        </main>
        <GardenCelebration />
        <NoorReward />
        <RamadanLayer />
        <SiteFooter />
        <Announcer />
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
