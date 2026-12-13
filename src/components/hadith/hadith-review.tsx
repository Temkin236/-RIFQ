"use client";

import { useEffect, useId, useState } from "react";
import { announce } from "@/components/a11y/announcer";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { useI18n } from "@/lib/i18n/use-i18n";
import { COLLECTION_NAMES, type HadithRecord, type HadithText, type ReviewStatus } from "@/lib/hadith/types";
import { getSupabase, useSession } from "@/lib/sync/supabase";

type Queue = { s: "loading" } | { s: "signin" } | { s: "denied" } | { s: "error" } | { s: "ok"; records: HadithRecord[] };

/**
 * Review queue for imported hadith references. Reviewers read the live source text next to the
 * reference, then approve (with grade and grading authority), withhold or reject. Every decision
 * goes through the review_hadith() database function, which checks the reviewer and records history.
 */
export function HadithReview() {
  const { t } = useI18n();
  const R = t.hadith.review;
  const sb = getSupabase();
  const { session, ready } = useSession();
  const [queue, setQueue] = useState<Queue>({ s: "loading" });
  const [tick, setTick] = useState(0);
  const token = session?.access_token;
  const userId = session?.user.id;

  useEffect(() => {
    if (!sb || !token || !userId) return;
    let live = true;
    (async () => {
      const me = await sb.from("content_reviewers").select("user_id").eq("user_id", userId).maybeSingle();
      if (!live) return;
      if (!me.data) return setQueue({ s: "denied" });
      const res = await fetch("/api/hadith?kind=queue", { headers: { authorization: `Bearer ${token}` } });
      const body = await res.json().catch(() => null);
      if (!live) return;
      setQueue(res.ok && body?.status === "ok" ? { s: "ok", records: body.records } : { s: "error" });
    })();
    return () => {
      live = false;
    };
  }, [sb, token, userId, tick]);
  const shown: Queue = ready && (!sb || !token) ? { s: "signin" } : queue;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <PageHeader title={R.title} intro={R.intro} />
      <div className="mt-8" aria-live="polite" data-testid="review-state">
        {shown.s === "loading" && <p className="text-muted">{t.hadith.loading}</p>}
        {shown.s === "signin" && <p>{R.signIn}</p>}
        {shown.s === "denied" && <p>{R.denied}</p>}
        {shown.s === "error" && <p className="text-danger">{t.hadith.error}</p>}
        {shown.s === "ok" && !shown.records.length && <p>{R.empty}</p>}
      </div>
      {shown.s === "ok" && (
        <ul className="mt-4 space-y-6">
          {shown.records.map((r) => (
            <li key={r.id}>
              <ReviewItem record={r} token={token!} onDone={() => setTick((x) => x + 1)} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ReviewItem({ record, token, onDone }: { record: HadithRecord; token: string; onDone: () => void }) {
  const { t } = useI18n();
  const R = t.hadith.review;
  const ids = useId();
  const sb = getSupabase();
  const [text, setText] = useState<HadithText | null>(null);
  const [grade, setGrade] = useState("");
  const [gradedBy, setGradedBy] = useState("");
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    let live = true;
    fetch(`/api/hadith?kind=text&id=${record.id}`, { headers: { authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((b) => {
        if (!live || b.status !== "ok") return;
        setText(b.text);
        // Pre-fill from the source's own grade; the reviewer still confirms it.
        const g = b.text.english?.grades?.[0] ?? b.text.arabic?.grades?.[0];
        if (g) {
          setGrade((x) => x || g.grade);
          setGradedBy((x) => x || g.gradedBy || "");
        }
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [record.id, token]);

  const decide = async (status: ReviewStatus) => {
    if (status === "approved" && (!grade.trim() || !gradedBy.trim())) return setMsg(R.needGrade);
    const { error } = await sb!.rpc("review_hadith", { p_record: record.id, p_status: status, p_grade: grade || null, p_graded_by: gradedBy || null, p_note: note || null });
    if (error) return setMsg(R.failed);
    announce(status === "approved" ? R.approved : status === "withheld" ? R.withheldDone : R.rejected, { force: true });
    onDone();
  };

  const field = "mt-1 min-h-target w-full rounded-xl border-2 border-line-strong bg-card px-3";
  return (
    <article className="rounded-3xl border border-line bg-card p-6" aria-labelledby={`${ids}-h`}>
      <h2 id={`${ids}-h`} className="text-xl font-semibold">
        {COLLECTION_NAMES[record.collection].en} {record.hadithNumber}
      </h2>
      <p className="text-sm">
        <a href={record.sourceUrl} rel="noopener" className="text-brand underline">
          {record.sourceUrl}
        </a>
      </p>
      {text?.arabic && (
        <div lang="ar" dir="rtl" className="mt-3 text-xl leading-loose">
          {text.arabic.paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      )}
      {text?.english && (
        <div lang="en" className="mt-3">
          {text.english.paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      )}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="font-semibold">
          {R.grade}
          <input className={field} value={grade} onChange={(e) => setGrade(e.target.value)} maxLength={80} />
        </label>
        <label className="font-semibold">
          {R.gradedBy}
          <input className={field} value={gradedBy} onChange={(e) => setGradedBy(e.target.value)} maxLength={120} />
        </label>
        <label className="font-semibold sm:col-span-2">
          {R.note}
          <textarea className={`${field} py-2`} value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} rows={2} />
        </label>
      </div>
      {msg && (
        <p role="alert" className="mt-2 font-semibold text-danger">
          {msg}
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button onClick={() => decide("approved")}>{R.approve}</Button>
        <Button variant="secondary" onClick={() => decide("withheld")}>
          {R.withhold}
        </Button>
        <Button variant="danger" onClick={() => decide("rejected")}>
          {R.reject}
        </Button>
      </div>
    </article>
  );
}
