"use client";

import { useId, useState, type FormEvent } from "react";
import { announce } from "@/components/a11y/announcer";
import { Button, ButtonLink } from "@/components/ui/button";
import { IconShield } from "@/components/ui/icons";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import { getSupabase, useSession } from "@/lib/sync/supabase";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function SignIn() {
  const { t } = useI18n();
  const { session } = useSession();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");
  const id = useId();
  const sb = getSupabase();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const value = email.trim();
    if (!EMAIL.test(value)) {
      setError(t.auth.invalidEmail);
      return;
    }
    if (!sb) return;
    setError("");
    setState("sending");
    const { error: err } = await sb.auth.signInWithOtp({
      email: value,
      options: { emailRedirectTo: `${window.location.origin}/dashboard` },
    });
    if (err) {
      setState("idle");
      setError(t.auth.error);
      return;
    }
    setState("sent");
    announce(fmt(t.auth.sent, { email: value }), { force: true });
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
      <h1 className="font-display text-4xl font-semibold tracking-tight">{t.auth.title}</h1>
      <p className="mt-3 text-lg text-muted">{t.auth.intro}</p>

      <div className="mt-8 rounded-3xl border border-line bg-card p-6 shadow-soft sm:p-8">
        {!sb ? (
          <>
            <p className="rounded-2xl bg-surface-2 p-4">{t.auth.notConfigured}</p>
            <ButtonLink href="/dashboard" className="mt-6 w-full" size="lg">
              {t.auth.continueGuest}
            </ButtonLink>
          </>
        ) : session ? (
          <>
            <p className="text-lg font-semibold">{fmt(t.auth.signedIn, { email: session.user.email ?? "" })}</p>
            <ButtonLink href="/dashboard" className="mt-6 w-full" size="lg">
              {t.auth.goDashboard}
            </ButtonLink>
          </>
        ) : state === "sent" ? (
          <p className="text-lg font-semibold">
            {fmt(t.auth.sent, { email: email.trim() })}
          </p>
        ) : (
          <form onSubmit={submit} noValidate>
            <label htmlFor={id} className="font-semibold">
              {t.auth.email}
            </label>
            <p id={`${id}-hint`} className="text-sm text-muted">
              {t.auth.emailHint}
            </p>
            <input
              id={id}
              type="email"
              autoComplete="email"
              inputMode="email"
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={!!error}
              aria-describedby={`${id}-hint${error ? ` ${id}-err` : ""}`}
              className="mt-2 min-h-target w-full rounded-2xl border-2 border-line-strong bg-surface px-4 text-lg focus:border-brand aria-[invalid=true]:border-danger"
            />
            {error && (
              <p id={`${id}-err`} role="alert" className="mt-2 font-semibold text-danger">
                {error}
              </p>
            )}
            <Button type="submit" size="lg" className="mt-5 w-full" disabled={state === "sending"}>
              {state === "sending" ? t.auth.sending : t.auth.send}
            </Button>
            <ButtonLink href="/dashboard" variant="ghost" className="mt-2 w-full">
              {t.auth.continueGuest}
            </ButtonLink>
          </form>
        )}
      </div>
      <p className="mt-6 flex items-start gap-2 text-sm text-muted">
        <IconShield size={20} className="shrink-0 text-brand" />
        {t.auth.privacy}
      </p>
    </div>
  );
}
