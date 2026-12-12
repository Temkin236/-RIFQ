import "./shims/companion-api";
import { StrictMode, Suspense, use, useMemo, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { Announcer } from "@/components/a11y/announcer";
import { SkipLink } from "@/components/layout/skip-link";
import { PrefsSync } from "@/components/layout/prefs-sync";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { SyncEngine } from "@/lib/sync/engine";
import { LandingView } from "@/components/landing/landing-view";
import { Onboarding } from "@/components/a11y/onboarding";
import { AccessibilityCenter } from "@/components/a11y/accessibility-center";
import { Companion } from "@/components/companion/companion";
import { Dashboard, type DailyVerse } from "@/components/dashboard/dashboard";
import { Profile } from "@/components/account/profile";
import { SignIn } from "@/components/account/sign-in";
import { LibraryView } from "@/components/quran/library-view";
import { QuranReader } from "@/components/quran/quran-reader";
import { DAILY_REFS } from "@/lib/quran/daily";
import { getSurahMeta, JUZ, SURAHS } from "@/lib/quran/meta";
import { loadSurah } from "@/lib/quran/load";
import { useLoc } from "./shims/router";
import "./app.css";
import "./demo.css";

const memo = new Map<string, Promise<unknown>>();
function useData<T>(key: string, load: () => Promise<T>): T {
  if (!memo.has(key)) memo.set(key, load());
  return use(memo.get(key) as Promise<T>);
}

function Home() {
  const sharh = useData("s94", () => loadSurah(94));
  const verses = sharh ? sharh.ayahs.filter((a) => a.n === 5 || a.n === 6) : [];
  return <LandingView verses={verses} surahId={94} surahNameAr={sharh?.nameAr ?? ""} surahNameTr={sharh?.nameTr ?? ""} />;
}
function Fatiha({ kind }: { kind: "onboarding" | "a11y" }) {
  const f = useData("s1", () => loadSurah(1))!;
  const props = { sample: f.ayahs[1], surahName: f.nameTr, surahNameAr: f.nameAr };
  return kind === "onboarding" ? <Onboarding {...props} /> : <AccessibilityCenter {...props} />;
}
function Daily() {
  const daily = useData("daily", async () => {
    const out: DailyVerse[] = [];
    for (const [s, a] of DAILY_REFS) {
      const surah = await loadSurah(s);
      const ayah = surah?.ayahs[a - 1];
      if (surah && ayah) out.push({ surah: s, nameTr: surah.nameTr, nameAr: surah.nameAr, ayah });
    }
    return out;
  });
  return <Dashboard daily={daily} />;
}
function Reader({ id }: { id: number }) {
  const pair = useData(`r${id}`, async () => {
    const s = await loadSurah(id);
    const f = id === 1 || id === 9 ? null : await loadSurah(1);
    return { s, basmala: f?.ayahs[0]?.ar ?? null };
  });
  if (!pair.s) return <NotFound />;
  return (
    <QuranReader
      key={id}
      surah={pair.s}
      basmala={pair.basmala}
      prev={id > 1 ? getSurahMeta(id - 1)! : null}
      next={id < 114 ? getSurahMeta(id + 1)! : null}
    />
  );
}
function NotFound() {
  return <div className="mx-auto max-w-3xl px-4 py-16 text-center">Page not found.</div>;
}

function Route(): ReactNode {
  const { pathname, search } = useLoc();
  const m = pathname.match(/^\/quran\/(\d+)\/?$/);
  if (m) return <Reader key={pathname + search} id={Number(m[1])} />;
  switch (pathname.replace(/\/$/, "") || "/") {
    case "/": return <Home />;
    case "/onboarding": return <Fatiha kind="onboarding" />;
    case "/accessibility": return <Fatiha kind="a11y" />;
    case "/quran": return <LibraryView surahs={SURAHS} juz={JUZ} />;
    case "/companion": return <Companion key={search} />;
    case "/dashboard": return <Daily />;
    case "/profile": return <Profile />;
    case "/auth/sign-in": return <SignIn />;
    default: return <NotFound />;
  }
}

function App() {
  const { pathname } = useLoc();
  const fallback = useMemo(() => <div className="mx-auto max-w-7xl px-4 py-16 text-center" aria-busy="true">…</div>, []);
  return (
    <>
      <PrefsSync />
      <SyncEngine />
      <SkipLink />
      <SiteHeader />
      <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
        <Suspense key={pathname} fallback={fallback}>
          <Route />
        </Suspense>
      </main>
      <SiteFooter />
      <Announcer />
    </>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
