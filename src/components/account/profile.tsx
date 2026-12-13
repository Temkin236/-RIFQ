"use client";

import { gardenStore } from "@/lib/garden/store";
import { hadithStore } from "@/lib/hadith/store";
import { useState } from "react";
import { announce } from "@/components/a11y/announcer";
import { Button, ButtonLink } from "@/components/ui/button";
import { IconShield, IconTrash } from "@/components/ui/icons";
import { clearConversations, getConversations } from "@/lib/ai/chat-store";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import { getPrefs, replacePrefs } from "@/lib/prefs/store";
import { DEFAULT_PREFS } from "@/lib/prefs/types";
import { clearReading, getReading } from "@/lib/quran/reading-store";
import { learnStore } from "@/lib/learn/store";
import { worshipStore } from "@/lib/worship/store";
import { clearSyncMarker, useSyncStatus } from "@/lib/sync/engine";
import { getSupabase, useSession } from "@/lib/sync/supabase";

export function Profile() {
  const { t } = useI18n();
  const { session } = useSession();
  const sync = useSyncStatus();
  const [confirm, setConfirm] = useState<"local" | "cloud" | null>(null);
  const sb = getSupabase();

  const exportData = () => {
    const data = {
      app: "RIFQ",
      exportedAt: new Date().toISOString(),
      preferences: getPrefs(),
      reading: getReading(),
      conversations: getConversations(),
      learning: learnStore.get(),
      worship: worshipStore.get(),
      garden: gardenStore.get(),
      hadith: hadithStore.get(),
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `rifq-data-${data.exportedAt.slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    announce(t.profile.exported, { force: true });
  };

  const deleteLocal = () => {
    const lang = getPrefs().lang;
    clearConversations();
    clearReading();
    learnStore.clear();
    worshipStore.clear();
    gardenStore.clear();
    hadithStore.clear();
    clearSyncMarker();
    replacePrefs({ ...DEFAULT_PREFS, lang });
    setConfirm(null);
    announce(t.profile.deleted, { force: true });
  };

  const deleteCloud = async () => {
    if (!sb || !session) return;
    const uid = session.user.id;
    await Promise.all([
      sb.from("preferences").delete().eq("user_id", uid),
      sb.from("bookmarks").delete().eq("user_id", uid),
      sb.from("reading_progress").delete().eq("user_id", uid),
      sb.from("learning_progress").delete().eq("user_id", uid),
      sb.rpc("delete_my_garden"),
      sb.rpc("delete_my_hadith_data"),
    ]);
    clearSyncMarker();
    await sb.auth.signOut();
    setConfirm(null);
    announce(t.profile.cloudDeleted, { force: true });
  };

  const signOut = async () => {
    await sb?.auth.signOut();
    clearSyncMarker();
    announce(t.profile.signedOut, { force: true });
  };

  const card = "rounded-3xl glass p-6 shadow-soft sm:p-8";

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="font-display text-4xl font-semibold tracking-tight">{t.profile.title}</h1>

      <section aria-labelledby="acct" className={`mt-8 ${card}`}>
        <h2 id="acct" className="text-xl font-semibold">
          {t.profile.accountTitle}
        </h2>
        {session ? (
          <>
            <p className="mt-3 text-lg">{fmt(t.profile.signedInAs, { email: session.user.email ?? "" })}</p>
            <p className="mt-1 text-sm text-muted">{sync === "offline" ? t.offline.syncPaused : sync === "error" ? t.auth.syncError : sync === "syncing" ? t.auth.syncing : t.dashboard.syncedNote}</p>
            <Button variant="secondary" className="mt-4" onClick={signOut}>
              {t.profile.signOut}
            </Button>
          </>
        ) : (
          <>
            <p className="mt-3 text-lg">{t.profile.guest}</p>
            <ButtonLink href="/auth/sign-in" className="mt-4">
              {t.nav.signIn}
            </ButtonLink>
          </>
        )}
      </section>

      <section aria-labelledby="data" className={`mt-6 ${card}`}>
        <h2 id="data" className="text-xl font-semibold">
          {t.profile.dataTitle}
        </h2>
        <p className="mt-3 text-muted">{t.profile.dataBody}</p>
        <p className="mt-2 flex items-center gap-2 text-sm text-muted">
          <IconShield size={18} className="text-brand" />
          {t.profile.conversationsNote}
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Button variant="secondary" onClick={exportData}>
            {t.profile.export}
          </Button>
          <Button variant="danger" onClick={() => setConfirm("local")} aria-expanded={confirm === "local"}>
            <IconTrash size={18} />
            {t.profile.deleteLocal}
          </Button>
          {session && (
            <Button variant="danger" onClick={() => setConfirm("cloud")} aria-expanded={confirm === "cloud"}>
              <IconTrash size={18} />
              {t.profile.deleteCloud}
            </Button>
          )}
        </div>
        {confirm === "local" && <Confirm text={t.profile.deleteLocalConfirm} yes={t.profile.confirmYes} no={t.common.back} onYes={deleteLocal} onNo={() => setConfirm(null)} />}
        {confirm === "cloud" && <Confirm text={t.profile.deleteCloudConfirm} yes={t.profile.confirmYes} no={t.common.back} onYes={() => void deleteCloud()} onNo={() => setConfirm(null)} />}
      </section>
    </div>
  );
}

function Confirm({ text, yes, no, onYes, onNo }: { text: string; yes: string; no: string; onYes: () => void; onNo: () => void }) {
  return (
    <div role="alertdialog" aria-labelledby="confirm-text" className="mt-4 rounded-2xl border-2 border-danger bg-danger-soft p-4">
      <p id="confirm-text" className="font-semibold text-danger">
        {text}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="danger" onClick={onYes} autoFocus>
          {yes}
        </Button>
        <Button variant="secondary" onClick={onNo}>
          {no}
        </Button>
      </div>
    </div>
  );
}
