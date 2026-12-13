"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { announce } from "@/components/a11y/announcer";
import { Button } from "@/components/ui/button";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import { usePrefs } from "@/lib/prefs/store";
import { recordAnswer } from "@/lib/quiz/store";
import { isCorrect, pick, type Question, type Response } from "@/lib/quiz/types";

const TIME_LIMIT = 30;

/** Stable shuffle of indices for a question (so match/order don't start solved). */
function scramble(n: number, key: string): number[] {
  let h = 0;
  for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const idx = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) {
    h = (h * 1103515245 + 12345) >>> 0;
    const j = h % (i + 1);
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  // Never present an already-solved order.
  if (idx.every((v, i) => v === i) && n > 1) idx.push(idx.shift()!);
  return idx;
}

export function answerText(q: Question, lang: string): string {
  switch (q.type) {
    case "mcq":
    case "identify_ref":
      return pick(q.options.find((o) => o.id === q.answer)!.label, lang);
    case "true_false":
      return String(q.answer);
    case "match":
      return q.pairs.map((p) => `${pick(p.left, lang)} → ${pick(p.right, lang)}`).join("; ");
    case "order":
      return q.items.map((i) => pick(i.label, lang)).join(" → ");
  }
}

export function QuestionView({
  q,
  index,
  total,
  timed,
  onAnswered,
}: {
  q: Question;
  index: number;
  total: number;
  timed: boolean;
  onAnswered: (correct: boolean) => void;
}) {
  const { t, lang } = useI18n();
  const Q = t.quiz;
  const ids = useId();
  const prefs = usePrefs();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [choice, setChoice] = useState<string | boolean | null>(null);
  const rightOrder = q.type === "match" ? scramble(q.pairs.length, q.id) : [];
  const [matchSel, setMatchSel] = useState<(number | null)[]>(q.type === "match" ? q.pairs.map(() => null) : []);
  const [order, setOrder] = useState<string[]>(q.type === "order" ? scramble(q.items.length, q.id).map((i) => q.items[i].id) : []);
  const [result, setResult] = useState<{ correct: boolean; timeout?: boolean } | null>(null);
  const [left, setLeft] = useState(TIME_LIMIT);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const submit = (r: Response) => {
    if (result) return;
    const correct = isCorrect(q, r);
    setResult({ correct, timeout: r.type === "timeout" });
    recordAnswer(q, correct);
    announce(r.type === "timeout" ? Q.timeUp : correct ? Q.correct : fmt(Q.incorrect, { answer: label(answerText(q, lang)) }), { force: true });
    onAnswered(correct);
  };
  const label = (s: string) => (s === "true" ? Q.trueLabel : s === "false" ? Q.falseLabel : s);

  const submitRef = useRef(submit);
  useEffect(() => {
    submitRef.current = submit;
  });
  useEffect(() => {
    if (!timed || result) return;
    if (left <= 0) {
      submitRef.current({ type: "timeout" });
      return;
    }
    const id = setTimeout(() => setLeft((x) => x - 1), 1000);
    return () => clearTimeout(id);
  }, [timed, left, result]);

  const canSubmit =
    q.type === "match" ? matchSel.every((m) => m !== null) : q.type === "order" ? true : choice !== null;
  const doSubmit = () => {
    if (q.type === "match") submit({ type: "match", choice: matchSel.map((m) => rightOrder[m!]) });
    else if (q.type === "order") submit({ type: "order", choice: order });
    else if (q.type === "true_false") submit({ type: "true_false", choice: choice as boolean });
    else submit({ type: q.type, choice: choice as string });
  };

  const optionBtn = (selected: boolean, state?: "right" | "wrong") =>
    `flex min-h-target w-full items-center rounded-2xl border-2 px-4 py-3 text-start text-lg font-semibold ${
      state === "right" ? "border-brand bg-brand-soft" : state === "wrong" ? "border-danger bg-danger-soft" : selected ? "border-brand bg-brand-soft" : "border-line bg-card hover:border-brand"
    }`;
  const optState = (id: string | boolean) => (!result ? undefined : id === (q as { answer?: unknown }).answer ? "right" : id === choice ? "wrong" : undefined);

  return (
    <section aria-labelledby={`${ids}-q`} data-testid="quiz-question" data-type={q.type}>
      <p className="text-sm font-semibold text-accent-ink">
        {fmt(Q.question, { n: index + 1, total })} · {Q.categories[q.category]}
      </p>
      {timed && !result && (
        <p className="mt-1 text-sm font-semibold tabular-nums" data-testid="quiz-timer">
          <span aria-hidden="true">{fmt(Q.timeLeft, { n: left })}</span>
          <span className="sr-only" aria-live="polite">
            {left === 10 ? fmt(Q.timeLeft, { n: 10 }) : ""}
          </span>
        </p>
      )}
      <h2 id={`${ids}-q`} ref={headingRef} tabIndex={-1} className="mt-2 font-display text-2xl font-semibold focus:outline-none sm:text-3xl">
        {pick(q.prompt, lang)}
      </h2>

      {q.type === "identify_ref" && (
        <figure className="mt-4 rounded-3xl border border-line bg-card p-5" data-testid="quiz-verse">
          <figcaption className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">{Q.verseLabel}</figcaption>
          <p lang="ar" dir="rtl" className="mt-2 font-quran leading-loose" style={{ fontSize: `${1.75 * prefs.arabicScale}rem` }}>
            {q.verse.ar}
          </p>
          {prefs.translation !== "none" && (
            <p lang={lang === "am" ? "am" : "en"} className="mt-2 text-lg">
              {lang === "am" ? q.verse.am : q.verse.en}{" "}
              <span className="text-sm text-muted">({lang === "am" ? Q.translationAm : Q.translationEn})</span>
            </p>
          )}
        </figure>
      )}

      <div className="mt-5">
        {(q.type === "mcq" || q.type === "identify_ref") && (
          <div role="radiogroup" aria-labelledby={`${ids}-q`} className="grid gap-2 sm:grid-cols-2">
            {q.options.map((o) => (
              <button
                key={o.id}
                type="button"
                role="radio"
                aria-checked={choice === o.id}
                disabled={!!result}
                onClick={() => setChoice(o.id)}
                className={optionBtn(choice === o.id, optState(o.id))}
                data-testid="quiz-option"
              >
                {pick(o.label, lang)}
              </button>
            ))}
          </div>
        )}
        {q.type === "true_false" && (
          <div role="radiogroup" aria-labelledby={`${ids}-q`} className="grid max-w-md grid-cols-2 gap-2">
            {[true, false].map((v) => (
              <button
                key={String(v)}
                type="button"
                role="radio"
                aria-checked={choice === v}
                disabled={!!result}
                onClick={() => setChoice(v)}
                className={optionBtn(choice === v, optState(v))}
                data-testid="quiz-option"
              >
                {v ? Q.trueLabel : Q.falseLabel}
              </button>
            ))}
          </div>
        )}
        {q.type === "match" && (
          <fieldset>
            <legend className="text-muted">{Q.matchHint}</legend>
            <ul className="mt-3 grid gap-3">
              {q.pairs.map((p, i) => (
                <li key={i} className="grid items-center gap-2 sm:grid-cols-[1fr_12rem]">
                  <label htmlFor={`${ids}-m${i}`} className="text-lg font-semibold">
                    {pick(p.left, lang)}
                  </label>
                  <select
                    id={`${ids}-m${i}`}
                    disabled={!!result}
                    value={matchSel[i] ?? ""}
                    onChange={(e) => setMatchSel((m) => m.map((x, j) => (j === i ? (e.target.value === "" ? null : Number(e.target.value)) : x)))}
                    className={`min-h-target rounded-xl border-2 bg-card px-3 text-lg ${result ? (rightOrder[matchSel[i]!] === i ? "border-brand" : "border-danger") : "border-line-strong"}`}
                    data-testid="quiz-match"
                  >
                    <option value="">{Q.matchChoose}</option>
                    {rightOrder.map((ri, k) => (
                      <option key={k} value={k}>
                        {pick(q.pairs[ri].right, lang)}
                      </option>
                    ))}
                  </select>
                </li>
              ))}
            </ul>
          </fieldset>
        )}
        {q.type === "order" && (
          <div>
            <p className="text-muted" id={`${ids}-oh`}>
              {Q.orderHint}
            </p>
            <ol className="mt-3 grid gap-2" aria-describedby={`${ids}-oh`} data-testid="quiz-order">
              {order.map((id, i) => {
                const item = q.items.find((x) => x.id === id)!;
                const name = pick(item.label, lang);
                const ok = result ? q.items[i].id === id : undefined;
                return (
                  <li
                    key={id}
                    className={`flex items-center gap-2 rounded-2xl border-2 bg-card px-3 py-2 ${ok === undefined ? "border-line" : ok ? "border-brand" : "border-danger"}`}
                  >
                    <span className="w-8 text-center font-semibold tabular-nums text-muted" aria-label={fmt(Q.position, { n: i + 1 })}>
                      {i + 1}
                    </span>
                    <span className="flex-1 text-lg font-semibold">{name}</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      disabled={!!result || i === 0}
                      aria-label={fmt(Q.moveUp, { item: name })}
                      onClick={() => setOrder((o) => o.map((x, j) => (j === i - 1 ? o[i] : j === i ? o[i - 1] : x)))}
                    >
                      ↑
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      disabled={!!result || i === order.length - 1}
                      aria-label={fmt(Q.moveDown, { item: name })}
                      onClick={() => setOrder((o) => o.map((x, j) => (j === i + 1 ? o[i] : j === i ? o[i + 1] : x)))}
                    >
                      ↓
                    </Button>
                  </li>
                );
              })}
            </ol>
          </div>
        )}
      </div>

      {!result && (
        <Button className="mt-5" size="lg" disabled={!canSubmit} onClick={doSubmit} data-testid="quiz-check">
          {Q.check}
        </Button>
      )}

      {result && (
        <div className="mt-5 rounded-3xl border-2 border-line bg-card p-5" data-testid="quiz-feedback">
          <p className={`text-lg font-semibold ${result.correct ? "text-brand" : "text-danger"}`} data-testid="quiz-verdict">
            {result.timeout ? Q.timeUp + " " : ""}
            {result.correct ? Q.correct : fmt(Q.incorrect, { answer: label(answerText(q, lang)) })}
          </p>
          <h3 className="mt-3 text-sm font-semibold uppercase tracking-[0.12em] text-muted">{Q.explanation}</h3>
          <p className="mt-1 text-lg">{pick(q.explanation, lang)}</p>
          <h3 className="mt-3 text-sm font-semibold uppercase tracking-[0.12em] text-muted">{Q.source}</h3>
          <p className="mt-1 text-sm text-muted" data-testid="quiz-source">
            {q.source.kind === "data" ? fmt(Q.sourceData, { label: q.source.label }) : q.source.label}
            {q.reviewer ? ` · ${fmt(Q.reviewedBy, { name: q.reviewer })}` : ""}
          </p>
          {q.source.ref && q.source.href?.startsWith("/quran/") && (
            <Link href={q.source.href} className="mt-2 inline-flex min-h-target items-center font-semibold text-brand underline underline-offset-4">
              {fmt(Q.openVerse, { ref: q.source.ref })}
            </Link>
          )}
        </div>
      )}
    </section>
  );
}
