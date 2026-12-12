"use client";

import { useId, useState } from "react";
import { announce } from "@/components/a11y/announcer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { IconCalendar, IconCheck, IconFlag, IconPin } from "@/components/ui/icons";
import { useI18n } from "@/lib/i18n/use-i18n";
import { localeFor } from "@/lib/worship/use-prayer";
import { ACCESS_FEATURES, type CommunityPost } from "@/lib/community/types";
import { getSupabase, useSession } from "@/lib/sync/supabase";

export function formatWhen(p: Pick<CommunityPost, "starts_at" | "ends_at">, lang: string) {
  const f = new Intl.DateTimeFormat(localeFor(lang), { dateStyle: "full", timeStyle: "short" });
  const start = new Date(p.starts_at);
  if (!p.ends_at) return f.format(start);
  return f.formatRange(start, new Date(p.ends_at));
}

export function PostCard({ post, actions }: { post: CommunityPost; actions?: React.ReactNode }) {
  const { t, lang } = useI18n();
  const C = t.community;
  const features = ACCESS_FEATURES.filter((f) => post.accessibility?.[f] || (f === "online" && post.is_online));
  const headingId = useId();
  return (
    <Card className="flex h-full flex-col p-6">
      <p className="eyebrow">{C.kindOne[post.kind]}</p>
      <h3 id={headingId} className="mt-1 font-display text-2xl font-semibold">
        {post.title}
      </h3>
      <dl className="mt-3 space-y-1.5">
        <div className="flex items-start gap-2">
          <dt>
            <IconCalendar size={18} className="mt-1 text-accent-ink" />
            <span className="sr-only">{C.when}</span>
          </dt>
          <dd className="font-semibold">{formatWhen(post, lang)}</dd>
        </div>
        {(post.location || post.is_online) && (
          <div className="flex items-start gap-2">
            <dt>
              <IconPin size={18} className="mt-1 text-accent-ink" />
              <span className="sr-only">{C.where}</span>
            </dt>
            <dd>{[post.location, post.is_online ? C.online : null].filter(Boolean).join(" · ")}</dd>
          </div>
        )}
        {post.organizer && (
          <div className="flex gap-1 text-muted">
            <dt>{C.organizer}:</dt>
            <dd>{post.organizer}</dd>
          </div>
        )}
      </dl>
      <p className="mt-4 whitespace-pre-line">{post.description}</p>
      <div className="mt-4">
        <p className="text-sm font-semibold">{C.access}</p>
        {features.length ? (
          <ul className="mt-1 flex flex-wrap gap-2">
            {features.map((f) => (
              <li key={f} className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-3 py-1 text-sm font-semibold text-brand">
                <IconCheck size={14} />
                {C.features[f]}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">{C.accessNone}</p>
        )}
      </div>
      <div className="mt-auto pt-5">{actions ?? <ReportButton postId={post.id} title={post.title} />}</div>
    </Card>
  );
}

function ReportButton({ postId, title }: { postId: string; title: string }) {
  const { t } = useI18n();
  const C = t.community;
  const { session } = useSession();
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "sent" | "dup" | "error">("idle");
  const id = useId();
  if (state === "sent" || state === "dup") return <p role="status" className="text-sm font-semibold text-success">{state === "sent" ? C.reportSent : C.reportDuplicate}</p>;
  if (!open)
    return (
      <Button variant="ghost" onClick={() => setOpen(true)} aria-label={`${C.report}: ${title}`}>
        <IconFlag size={18} />
        {C.report}
      </Button>
    );
  if (!session) return <p className="text-sm">{C.reportNeedsSignIn}</p>;
  const send = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const reason = String(new FormData(e.currentTarget).get("reason") ?? "").trim().slice(0, 1000);
    if (reason.length < 3) return;
    setState("sending");
    const { error } = await getSupabase()!.from("reports").insert({ event_id: postId, reporter: session.user.id, reason });
    const next = !error ? "sent" : error.code === "23505" ? "dup" : "error";
    setState(next);
    if (next !== "error") announce(next === "sent" ? C.reportSent : C.reportDuplicate, { force: true });
  };
  return (
    <form onSubmit={send} className="space-y-2" aria-label={C.reportTitle}>
      <label htmlFor={id} className="block text-sm font-semibold">
        {C.reportReason}
      </label>
      <textarea id={id} name="reason" required minLength={3} maxLength={1000} rows={3} className="w-full rounded-xl border-2 border-line-strong bg-card p-3 text-fg" />
      {state === "error" && <p role="alert" className="text-sm font-semibold text-danger">{C.reportError}</p>}
      <div className="flex gap-2">
        <Button type="submit" variant="danger" disabled={state === "sending"}>
          {C.reportSend}
        </Button>
        <Button variant="secondary" onClick={() => setOpen(false)}>
          {C.reportCancel}
        </Button>
      </div>
    </form>
  );
}
