import type { Metadata } from "next";
import { Suspense } from "react";
import { Companion } from "@/components/companion/companion";

export const metadata: Metadata = { title: "AI Companion" };

export default function CompanionPage() {
  return (
    // useSearchParams (for ?ref=) needs a Suspense boundary so the rest of the page can prerender.
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-10 sm:px-6" aria-busy="true" />}>
      <Companion />
    </Suspense>
  );
}
