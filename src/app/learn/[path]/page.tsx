import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LearnPath } from "@/components/learn/learn-path";
import { PATHS, type PathId } from "@/lib/learn/curriculum";
import { loadVerses } from "@/lib/quran/load";
import { getSurahMeta } from "@/lib/quran/meta";

export function generateStaticParams() {
  return PATHS.map((p) => ({ path: p.id }));
}

const TITLES: Record<PathId, string> = {
  letters: "Arabic letters",
  harakat: "Vowel marks",
  reading: "Reading practice",
  tajweed: "Tajweed foundations",
};

export async function generateMetadata({ params }: PageProps<"/learn/[path]">): Promise<Metadata> {
  const { path } = await params;
  return { title: TITLES[path as PathId] ?? "Learn" };
}

export default async function LearnPathPage({ params }: PageProps<"/learn/[path]">) {
  const { path } = await params;
  const p = PATHS.find((x) => x.id === path);
  if (!p) notFound();
  const refs: [number, number][] = [];
  if (p.id === "reading")
    for (const l of p.lessons) if (l.kind === "reading") for (let n = 1; n <= getSurahMeta(l.surah)!.verses; n++) refs.push([l.surah, n]);
  const verses = refs.length ? await loadVerses(refs) : {};
  return <LearnPath pathId={p.id} verses={verses} />;
}
