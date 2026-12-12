// Browser stand-in for POST /api/companion with no API key: the same request validation and
// verified-verse retrieval as the server route, followed by the "AI not configured" notice.
const realFetch = window.fetch.bind(window);

window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  if (!url.endsWith("/api/companion")) return realFetch(input, init);
  const [{ validateCompanionRequest }, { retrieveSources }] = await Promise.all([
    import("@/lib/ai/validate"),
    import("@/lib/ai/retrieve"),
  ]);
  let body: unknown;
  try {
    body = JSON.parse(String(init?.body ?? ""));
  } catch {
    body = null;
  }
  const req = validateCompanionRequest(body);
  if (!req) return new Response(JSON.stringify({ type: "error", code: "invalid" }), { status: 400 });
  const users = req.messages.filter((m) => m.role === "user");
  const question = users[users.length - 1].content;
  const previous = users.length > 1 ? users[users.length - 2].content : "";
  const sources = await retrieveSources(question, previous, req.focusRef);
  const lines = [{ type: "sources", sources }, { type: "notice", code: "ai_unconfigured" }, { type: "done" }]
    .map((e) => JSON.stringify(e) + "\n")
    .join("");
  return new Response(lines, { status: 200, headers: { "content-type": "application/x-ndjson" } });
};
export {};
