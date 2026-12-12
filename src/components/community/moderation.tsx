"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { announce } from "@/components/a11y/announcer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { IconArrow } from "@/components/ui/icons";
import { PageHeader } from "@/components/ui/page-header";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import { POST_COLUMNS, type CommunityPost } from "@/lib/community/types";
import { getSupabase, useSession } from "@/lib/sync/supabase";
import { PostCard } from "./post-card";

type Report = { id: number; event_id: string; reason: string; created_at: string; community_events: { title: string } | null };
type State = { state: "loading" } | { state: "denied" } | { state: "ready"; pending: CommunityPost[]; reports: Report[] };

export function Moderation() {
  const { t } = useI18n();
  const M = t.community.moderate;
  const sb = getSupabase();
  const { session, ready } = useSession();
  const [data, setData] = useState<State>({ state: "loading" });
  const [tick, setTick] = useState(0);
  const [failed, setFailed] = useState(false);
  const userId = session?.user.id ?? null;

  useEffect(() => {
    if (!sb || !userId) return;
    let cancelled = false;
    (async () => {
      const mod = await sb.from("moderators").select("user_id").eq("user_id", userId).maybeSingle();
      if (cancelled) return;
      if (!mod.data) return setData({ state: "denied" });
      const [p, r] = await Promise.all([
        sb.from("community_events").select(POST_COLUMNS).eq("status", "pending").order("created_at"),
        sb.from("reports").select("id,event_id,reason,created_at,community_events(title)").order("created_at"),
      ]);
      if (!cancelled) setData({ state: "ready", pending: (p.data ?? []) as CommunityPost[], reports: (r.data ?? []) as unknown as Report[] });
    })();
    return () => {
      cancelled = true;
    };
  }, [sb, userId, tick]);

  const review = async (id: string, status: "approved" | "rejected") => {
    const { error } = await sb!.from("community_events").update({ status, reviewed_at: new Date().toISOString(), reviewed_by: userId }).eq("id", id);
    setFailed(!!error);
    if (!error) {
      announce(status === "approved" ? M.approved : M.rejected, { force: true });
      setTick((x) => x + 1);
    }
  };
  const dismiss = async (id: number) => {
    const { error } = await sb!.from("reports").delete().eq("id", id);
    setFailed(!!error);
    if (!error) {
      announce(M.dismissed, { force: true });
      setTick((x) => x + 1);
    }
  };

  const denied = !sb || (ready && !session) || data.state === "denied";
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
      <Link href="/community" className="inline-flex min-h-target items-center gap-2 font-semibold text-brand underline-offset-4 hover:underline">
        <IconArrow size={18} className="-scale-x-100 rtl:scale-x-100" />
        {t.community.title}
      </Link>
      <PageHeader title={M.title} />
      {denied ? (
        <Card className="mt-8 p-6">
          <p>{sb ? M.notModerator : t.community.notConfigured}</p>
        </Card>
      ) : data.state !== "ready" ? (
        <div className="skeleton mt-8 h-40" />
      ) : (
        <>
          {failed && <p role="alert" className="mt-6 font-semibold text-danger">{M.error}</p>}
          <section aria-labelledby="pending-h" className="mt-10">
            <h2 id="pending-h" className="font-display text-3xl font-semibold">{M.pending}</h2>
            {data.pending.length === 0 ? (
              <p className="mt-3 text-muted">{M.noPending}</p>
            ) : (
              <ul className="mt-5 grid gap-5 md:grid-cols-2">
                {data.pending.map((p) => (
                  <li key={p.id}>
                    <PostCard
                      post={p}
                      actions={
                        <div className="flex flex-wrap gap-2">
                          <Button onClick={() => review(p.id, "approved")}>{M.approve}<span className="sr-only">: {p.title}</span></Button>
                          <Button variant="danger" onClick={() => review(p.id, "rejected")}>{M.reject}<span className="sr-only">: {p.title}</span></Button>
                        </div>
                      }
                    />
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section aria-labelledby="reports-h" className="mt-12">
            <h2 id="reports-h" className="font-display text-3xl font-semibold">{M.reports}</h2>
            {data.reports.length === 0 ? (
              <p className="mt-3 text-muted">{M.noReports}</p>
            ) : (
              <ul className="mt-5 space-y-3">
                {data.reports.map((r) => (
                  <li key={r.id}>
                    <Card className="p-5">
                      <p className="font-semibold">{fmt(M.reportOn, { title: r.community_events?.title ?? r.event_id })}</p>
                      <p className="mt-1 whitespace-pre-line">{r.reason}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Button variant="secondary" onClick={() => dismiss(r.id)}>{M.dismiss}</Button>
                        <Button variant="danger" onClick={() => review(r.event_id, "rejected")}>{M.reject}</Button>
                      </div>
                    </Card>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
