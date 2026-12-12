import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { QuranReader } from "@/components/quran/quran-reader";
import { getSurahMeta, SURAHS } from "@/lib/quran/meta";
import { loadSurah } from "@/lib/quran/load";

export function generateStaticParams() {
  return SURAHS.map((s) => ({ surah: String(s.id) }));
}

export async function generateMetadata({ params }: PageProps<"/quran/[surah]">): Promise<Metadata> {
  const { surah } = await params;
  const meta = getSurahMeta(Number(surah));
  return meta ? { title: `${meta.nameTr} (${meta.nameAr})` } : {};
}

export default async function SurahPage({ params }: PageProps<"/quran/[surah]">) {
  const { surah } = await params;
  const id = Number(surah);
  const data = await loadSurah(id);
  if (!data) notFound();
  // The basmala heading is taken from the verified text of 1:1, never typed by hand.
  const fatiha = id === 1 || id === 9 ? null : await loadSurah(1);
  const basmala = fatiha?.ayahs[0]?.ar ?? null;
  return (
    <QuranReader
      surah={data}
      basmala={basmala}
      prev={id > 1 ? getSurahMeta(id - 1)! : null}
      next={id < 114 ? getSurahMeta(id + 1)! : null}
    />
  );
}
