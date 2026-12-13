import type { Metadata } from "next";
import { HadithReview } from "@/components/hadith/hadith-review";

export const metadata: Metadata = { title: "Hadith review", robots: { index: false } };

export default function HadithReviewPage() {
  return <HadithReview />;
}
