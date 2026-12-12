"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { announce } from "@/components/a11y/announcer";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { useI18n } from "@/lib/i18n/use-i18n";
import { ACCESS_FEATURES, isCurrent, KINDS, POST_COLUMNS, toRow, validateDraft, type CommunityPost, type Draft, type DraftErrors, type PostKind } from "@/lib/community/types";
import { getSupabase, useSession } from "@/lib/sync/supabase";
import { PostCard } from "./post-card";

type Load = { state: "loading" } | { state: "error" } | { state: "ready"; posts: CommunityPost[] };

export function CommunityBoard() {
  const { t } = useI18n();
  const C = t.community;
  const sb = getSupabase();
  const { session } = useSession();
  const [kind, setKind] = useState<PostKind | "all">("all");
  const [load, setLoad] = useState<Load>({ state: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [mine, setMine] = useState<CommunityPost[]>([]);
  const [isMod, setIsMod] = useState(false);
  const userId = session?.user.id ?? null;

  useEffect(() => {
    if (!sb) return;
    let cancelled = false;
    sb.from("community_events")
      .select(POST_COLUMNS)
      .eq("status", "approved")
      .order("starts_at", { ascending: true })
      .limit(200)
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) setLoad({ state: "error" });
        else setLoad({ state: "ready", posts: ((data ?? []) as CommunityPost[]).filter((p) => isCurrent(p, Date.now())) });
      });
    return () => {
      cancelled = true;
    };
  }, [sb, attempt]);

  useEffect(() => {
    if (!sb || !userId) return;
    let cancelled = false;
    sb.from("community_events")
      .select(POST_COLUMNS)
      .eq("created_by", userId)
      .order("created_at", { ascending: false })
      .limit(20)
      .then(({ data }) => !cancelled && setMine((data ?? []) as CommunityPost[]));
    sb.from("moderators")
      .select("user_id")
      .eq("user_id", userId)
      .maybeSingle()
      .then(({ data }) => !cancelled && setIsMod(!!data));
    return () => {
      cancelled = true;
    };
  }, [sb, userId, attempt]);

  const posts = load.state === "ready" ? load.posts.filter((p) => kind === "all" || p.kind === kind) : [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
      <PageHeader eyebrow={t.nav.community} title={C.title} intro={C.intro}>
        {isMod && (
          <ButtonLink href="/community/moderate" variant="secondary" className="mt-6">
            {C.moderate.link}
          </ButtonLink>
        )}
      </PageHeader>

      {!sb ? (
        <Card className="mt-10 p-6 sm:p-8">
          <p className="text-lg" data-testid="community-not-configured">
            {C.notConfigured}
          </p>
          <p className="mt-4 text-sm text-muted">{C.guidelines}</p>
        </Card>
      ) : (
        <>
          <fieldset className="mt-10">
            <legend className="font-semibold">{C.filter}</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {(["all", ...KINDS] as const).map((k) => (
                <label key={k} className="press inline-flex min-h-target cursor-pointer items-center gap-2 rounded-full border-2 border-line-strong px-4 font-semibold has-[:checked]:border-brand has-[:checked]:bg-brand has-[:checked]:text-on-brand has-[:focus-visible]:outline-3">
                  <input type="radio" name="kind" className="sr-only" checked={kind === k} onChange={() => setKind(k)} />
                  {C.kinds[k]}
                </label>
              ))}
            </div>
          </fieldset>

          <section aria-live="polite" aria-busy={load.state === "loading"} className="mt-8">
            {load.state === "loading" && (
              <div className="grid gap-5 md:grid-cols-2">
                <p className="sr-only">{C.loading}</p>
                <div className="skeleton h-56" />
                <div className="skeleton h-56" />
              </div>
            )}
            {load.state === "error" && (
              <Card className="p-6">
                <p role="alert" className="font-semibold text-danger">
                  {C.loadError}
                </p>
                <Button className="mt-3" variant="secondary" onClick={() => { setLoad({ state: "loading" }); setAttempt((a) => a + 1); }}>
                  {C.retry}
                </Button>
              </Card>
            )}
            {load.state === "ready" && posts.length === 0 && (
              <Card className="p-6 sm:p-8" data-testid="community-empty">
                <p className="text-lg font-semibold">{C.empty}</p>
                <p className="mt-1 text-muted">{session ? C.emptySignedIn : C.emptyCta}</p>
              </Card>
            )}
            {posts.length > 0 && (
              <ul className="grid gap-5 md:grid-cols-2">
                {posts.map((p) => (
                  <li key={p.id}>
                    <PostCard post={p} />
                  </li>
                ))}
              </ul>
            )}
          </section>

          <div className="mt-12 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
            <SubmitForm onSubmitted={() => setAttempt((a) => a + 1)} />
            {mine.length > 0 && (
              <Card className="h-fit p-6">
                <h2 className="font-display text-2xl font-semibold">{C.mine.title}</h2>
                <ul className="mt-3 divide-y divide-line">
                  {mine.map((p) => (
                    <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                      <span className="font-semibold">{p.title}</span>
                      <span className="rounded-full bg-surface-2 px-3 py-1 text-sm">{C.mine.status[p.status]}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </div>
          <p className="mt-8 text-sm text-muted">{C.guidelines}</p>
        </>
      )}
    </div>
  );
}

const EMPTY: Draft = { kind: "event", title: "", description: "", starts_at: "", ends_at: "", location: "", is_online: false, organizer: "", accessibility: [] };

function SubmitForm({ onSubmitted }: { onSubmitted: () => void }) {
  const { t } = useI18n();
  const S = t.community.submit;
  const { session } = useSession();
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [errors, setErrors] = useState<DraftErrors>({});
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const id = useId();

  if (!session)
    return (
      <Card className="h-fit p-6 sm:p-8">
        <h2 className="font-display text-2xl font-semibold">{S.title}</h2>
        <p className="mt-2 text-muted">{S.signIn}</p>
        <Link href="/auth/sign-in" className="press mt-4 inline-flex min-h-target items-center rounded-xl bg-brand px-5 font-semibold text-on-brand">
          {S.signInCta}
        </Link>
      </Card>
    );

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateDraft(draft);
    setErrors(errs);
    if (Object.keys(errs).length) {
      announce(S.fixErrors, { force: true });
      document.getElementById(`${id}-${Object.keys(errs)[0]}`)?.focus();
      return;
    }
    setState("sending");
    const { error } = await getSupabase()!.from("community_events").insert(toRow(draft, session.user.id));
    if (error) return setState("error");
    setState("sent");
    setDraft(EMPTY);
    announce(S.sent, { force: true });
    onSubmitted();
  };
  const field = "mt-1 min-h-target w-full rounded-xl border-2 border-line-strong bg-card px-3 text-fg aria-[invalid=true]:border-danger";
  const err = (k: keyof DraftErrors) =>
    errors[k] ? (
      <p id={`${id}-${k}-err`} className="mt-1 text-sm font-semibold text-danger">
        {S.errors[k]}
      </p>
    ) : null;
  const a11y = (k: keyof DraftErrors, hint?: string) => ({
    id: `${id}-${k}`,
    "aria-invalid": errors[k] ? true : undefined,
    "aria-describedby": [errors[k] ? `${id}-${k}-err` : "", hint ?? ""].filter(Boolean).join(" ") || undefined,
  });

  return (
    <Card className="p-6 sm:p-8">
      <h2 className="font-display text-2xl font-semibold">{S.title}</h2>
      {state === "sent" && (
        <p role="status" className="mt-3 rounded-2xl bg-brand-soft p-4 font-semibold text-brand">
          {S.sent}
        </p>
      )}
      <form onSubmit={submit} noValidate className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${id}-kind`} className="font-semibold">{S.kind}</label>
          <select id={`${id}-kind`} value={draft.kind} onChange={(e) => set("kind", e.target.value as PostKind)} className={field}>
            {KINDS.map((k) => (
              <option key={k} value={k}>{t.community.kindOne[k]}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-organizer`} className="font-semibold">{S.organizer}</label>
          <input id={`${id}-organizer`} value={draft.organizer} maxLength={120} onChange={(e) => set("organizer", e.target.value)} className={field} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor={`${id}-title`} className="font-semibold">{S.postTitle}</label>
          <input {...a11y("title")} value={draft.title} maxLength={160} onChange={(e) => set("title", e.target.value)} className={field} />
          {err("title")}
        </div>
        <div className="sm:col-span-2">
          <label htmlFor={`${id}-description`} className="font-semibold">{S.description}</label>
          <p id={`${id}-desc-hint`} className="text-sm text-muted">{S.descriptionHint}</p>
          <textarea {...a11y("description", `${id}-desc-hint`)} rows={5} value={draft.description} maxLength={4000} onChange={(e) => set("description", e.target.value)} className={`${field} py-2`} />
          {err("description")}
        </div>
        <div>
          <label htmlFor={`${id}-starts_at`} className="font-semibold">{S.starts}</label>
          <input {...a11y("starts_at")} type="datetime-local" value={draft.starts_at} onChange={(e) => set("starts_at", e.target.value)} className={field} />
          {err("starts_at")}
        </div>
        <div>
          <label htmlFor={`${id}-ends_at`} className="font-semibold">{S.ends}</label>
          <input {...a11y("ends_at")} type="datetime-local" value={draft.ends_at} onChange={(e) => set("ends_at", e.target.value)} className={field} />
          {err("ends_at")}
        </div>
        <div className="sm:col-span-2">
          <label htmlFor={`${id}-location`} className="font-semibold">{S.location}</label>
          <p id={`${id}-loc-hint`} className="text-sm text-muted">{S.locationHint}</p>
          <input {...a11y("location", `${id}-loc-hint`)} value={draft.location} maxLength={200} onChange={(e) => set("location", e.target.value)} className={field} />
          {err("location")}
          <label className="mt-2 inline-flex min-h-target items-center gap-2 font-semibold">
            <input type="checkbox" checked={draft.is_online} onChange={(e) => set("is_online", e.target.checked)} className="size-5 accent-[var(--brand)]" />
            {S.isOnline}
          </label>
        </div>
        <fieldset className="sm:col-span-2">
          <legend className="font-semibold">{S.access}</legend>
          <div className="mt-1 grid gap-1 sm:grid-cols-2">
            {ACCESS_FEATURES.filter((f) => f !== "online").map((f) => (
              <label key={f} className="inline-flex min-h-target items-center gap-2">
                <input
                  type="checkbox"
                  checked={draft.accessibility.includes(f)}
                  onChange={(e) => set("accessibility", e.target.checked ? [...draft.accessibility, f] : draft.accessibility.filter((x) => x !== f))}
                  className="size-5 accent-[var(--brand)]"
                />
                {t.community.features[f]}
              </label>
            ))}
          </div>
        </fieldset>
        {state === "error" && <p role="alert" className="font-semibold text-danger sm:col-span-2">{S.error}</p>}
        <div className="sm:col-span-2">
          <Button type="submit" disabled={state === "sending"}>{state === "sending" ? S.sending : S.send}</Button>
        </div>
      </form>
    </Card>
  );
}
