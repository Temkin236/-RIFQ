import type { Metadata } from "next";
import { Moderation } from "@/components/community/moderation";

export const metadata: Metadata = { title: "Moderation", robots: { index: false } };

export default function ModeratePage() {
  return <Moderation />;
}
