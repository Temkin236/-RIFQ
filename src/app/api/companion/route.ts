import Anthropic from "@anthropic-ai/sdk";
import { buildUserTurn, SYSTEM_PROMPT } from "@/lib/ai/prompt";
import { clientKey, rateLimit } from "@/lib/ai/rate-limit";
import { retrieveSources, type Source } from "@/lib/ai/retrieve";
import { validateCompanionRequest } from "@/lib/ai/validate";

const MODEL = "claude-opus-5-5";

type Event =
  | { type: "sources"; sources: Source[] }
  | { type: "notice"; code: "ai_unconfigured" | "refused" }
  | { type: "text"; text: string }
  | { type: "done" }
  | { type: "error"; code: "upstream" | "rate_limited" };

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
  const sources = await retrieveSources(question, previous, req.focusRef);
  const hasKey = !!process.env.ANTHROPIC_API_KEY;

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (e: Event) => controller.enqueue(encoder.encode(`${JSON.stringify(e)}\n`));
      send({ type: "sources", sources });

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
              { role: "user", content: buildUserTurn(question, sources, req.lang, req.simple, focusLabel) },
            ],
          },
          { signal: request.signal },
        );

        for await (const event of messageStream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            send({ type: "text", text: event.delta.text });
          }
        }
        const final = await messageStream.finalMessage();
        if (final.stop_reason === "refusal") send({ type: "notice", code: "refused" });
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
