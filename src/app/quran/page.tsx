import type { Metadata } from "next";
import { LibraryView } from "@/components/quran/library-view";
import { JUZ, SURAHS } from "@/lib/quran/meta";

export const metadata: Metadata = { title: "Quran" };

export default function QuranLibraryPage() {
  return <LibraryView surahs={SURAHS} juz={JUZ} />;
}
