import type { AnswerCheck } from "./citations";
import type { QuestionKind } from "./classify";
import type { HadithEvidence, HadithSource } from "./hadith-evidence";
import type { Source } from "./retrieve";

/**
 * NDJSON events, in order: meta, sources, hadith (when gathered), then either a notice or the
 * streamed text, then check (after text), then done. An error event may replace the tail.
 */
export type CompanionEvent =
  | { type: "meta"; kind: QuestionKind; hadith: HadithEvidence["status"] | "skipped" }
  | { type: "sources"; sources: Source[] }
  | { type: "hadith"; hadith: HadithSource[] }
  | { type: "notice"; code: "ai_unconfigured" | "refused" | "no_evidence" }
  | { type: "check"; check: AnswerCheck }
  | { type: "text"; text: string }
  | { type: "done" }
  | { type: "error"; code: "upstream" | "rate_limited" };
