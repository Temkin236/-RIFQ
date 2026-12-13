import Anthropic from "@anthropic-ai/sdk";
import { checkAnswer } from "@/lib/ai/citations";
import { classifyQuestion } from "@/lib/ai/classify";
import type { CompanionEvent } from "@/lib/ai/events";
import { gatherHadithEvidence, hadithRefsIn, type HadithEvidence } from "@/lib/ai/hadith-evidence";
import { buildUserTurn, SYSTEM_PROMPT } from "@/lib/ai/prompt";
import { clientKey, rateLimit } from "@/lib/ai/rate-limit";
import { retrieveSources } from "@/lib/ai/retrieve";
import { validateCompanionRequest } from "@/lib/ai/validate";

const MODEL = "claude-opus-5-5";

const json = (status: number, body: object, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });

export async function POST(request: Request) {
  const limited = rateLimit(clientKey(request.headers));
  if (!limited.ok) {
    return json(429, { type: "error", code: "rate_limited" }, { "retry-after": String(limited.retryAfter) });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json(400, { type: "error", code: "invalid" });
  }
  const req = validateCompanionRequest(body);
  if (!req) return json(400, { type: "error", code: "invalid" });

  const userMessages = req.messages.filter((m) => m.role === "user");
  const question = userMessages[userMessages.length - 1].content;
  const previous = userMessages.length > 1 ? userMessages[userMessages.length - 2].content : "";
  const classification = classifyQuestion(question);
  if (classification.injection) console.warn("[companion] question flagged as possible prompt injection");
  const sources = await retrieveSources(question, previous, req.focusRef);
  // Hadith evidence only when the question is about hadith or names one (it costs upstream calls).
  const wantsHadith = classification.mentionsHadith || hadithRefsIn(question).length > 0;
  const evidence: HadithEvidence | null = wantsHadith ? await gatherHadithEvidence(question, sources) : null;
  const hadith = evidence?.hadith ?? [];
  const hasKey = !!process.env.ANTHROPIC_API_KEY;

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (e: CompanionEvent) => controller.enqueue(encoder.encode(`${JSON.stringify(e)}\n`));
      send({ type: "meta", kind: classification.kind, hadith: evidence?.status ?? "skipped" });
      send({ type: "sources", sources });
      if (evidence) send({ type: "hadith", hadith });

      if (!sources.length && !hadith.length) {
        // Evidence first: with nothing verified to ground an answer, the model is not asked.
        send({ type: "notice", code: "no_evidence" });
        send({ type: "done" });
        controller.close();
        return;
      }

      if (!hasKey) {
        // Honest fallback: retrieval still works, generation is clearly marked as unavailable.
        send({ type: "notice", code: "ai_unconfigured" });
        send({ type: "done" });
        controller.close();
        return;
      }

      try {
        const client = new Anthropic();
        const focusLabel = req.focusRef ? `Quran ${req.focusRef.surah}:${req.focusRef.ayah}` : null;
        const history = req.messages.slice(0, -1);
        const messageStream = client.beta.messages.stream(
          {
            model: MODEL,
            max_tokens: 4000,
            betas: ["server-side-fallback-2026-07-01"],
            fallbacks: "default",
            output_config: { effort: "medium" },
            system: SYSTEM_PROMPT,
            messages: [
              ...history,
              {
                role: "user",
                content: buildUserTurn(question, sources, req.lang, req.simple, focusLabel, {
                  hadith: evidence ? hadith : null,
                  classification,
                }),
              },
            ],
          },
          { signal: request.signal },
        );

        let answer = "";
        for await (const event of messageStream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            answer += event.delta.text;
            send({ type: "text", text: event.delta.text });
          }
        }
        const final = await messageStream.finalMessage();
        if (final.stop_reason === "refusal") send({ type: "notice", code: "refused" });
        if (answer) {
          const ids = [...sources.map((s) => s.id), ...hadith.map((h) => h.id)];
          const arabic = [...sources.map((s) => s.ar), ...hadith.map((h) => h.ar)];
          send({ type: "check", check: checkAnswer(answer, ids, arabic) });
        }
        send({ type: "done" });
      } catch (err) {
        if (request.signal.aborted) {
          controller.close();
          return;
        }
        // Log details server-side only; the client gets a generic code.
        if (err instanceof Anthropic.RateLimitError) console.warn("[companion] upstream rate limited");
        else if (err instanceof Anthropic.AuthenticationError) console.error("[companion] invalid ANTHROPIC_API_KEY");
        else if (err instanceof Anthropic.APIError) console.error("[companion] API error", err.status, err.message);
        else console.error("[companion] unexpected error", err);
        send({ type: "error", code: "upstream" });
      }
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "application/x-ndjson; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}
