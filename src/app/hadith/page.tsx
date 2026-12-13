import type { Metadata } from "next";
import { HadithLibrary } from "@/components/hadith/hadith-library";

export const metadata: Metadata = {
  title: "Sahih Hadith Library",
  description: "Reviewed narrations from Sahih al-Bukhari and Sahih Muslim, with collection, number, grade and source.",
};

export default function HadithPage() {
  return <HadithLibrary />;
}
