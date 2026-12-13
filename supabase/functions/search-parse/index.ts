// search-parse (PRD F3). See docs/API.md.
// POST { q } → { mode, category, item_name, tags, source, fallback, reason? }
// - Empty or nonsense input never calls the AI.
// - AI = OpenAI structured outputs (small model), 4.5 s budget so the app gets an answer within 5 s.
// - Timeout, 429 / spend limit, or any AI error → no retry, keyword fallback (fallback: true).
// - 30 AI calls per minute per user (anonymous: per hashed IP); over the limit → keyword fallback.
// - Identical queries reuse the AI result for 30 days (cache), so repeats cost nothing.
// Never log the API key or the query text.
import { corsHeaders, json, serviceClient } from "../_shared/http.ts";
import { clean, keywordFallback, normalize, type Parsed, type Reply, SCHEMA, skipReason, SYSTEM } from "./lib.ts";

const MODEL = Deno.env.get("SEARCH_PARSE_MODEL") ?? "gpt-4.1-mini";
const AI_TIMEOUT_MS = 4500;
const RATE_LIMIT = 30;           // per window
const RATE_WINDOW_S = 60;

async function callAI(q: string): Promise<Parsed | "timeout" | "unavailable"> {
  const key = Deno.env.get("OPENAI_API_KEY");
  if (!key) return "unavailable";
  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: MODEL,
        temperature: 0,
        max_tokens: 200,
        response_format: { type: "json_schema", json_schema: SCHEMA },
        messages: [{ role: "system", content: SYSTEM }, { role: "user", content: q }],
      }),
      signal: AbortSignal.timeout(AI_TIMEOUT_MS),
    });
    if (!res.ok) {
      // 429 covers rate limits and spend limits (project_spend_limit_exceeded / insufficient_quota): never retry.
      let code = "";
      try { code = (await res.json())?.error?.code ?? ""; } catch { /* ignore */ }
      console.error("search-parse: openai error", res.status, code);
      return "unavailable";
    }
    const body = await res.json();
    const content = body?.choices?.[0]?.message?.content;
    if (typeof content !== "string") return "unavailable";
    return clean(JSON.parse(content) as Parsed, q);
  } catch (e) {
    if (e instanceof DOMException && (e.name === "TimeoutError" || e.name === "AbortError")) return "timeout";
    console.error("search-parse: ai call failed", e instanceof Error ? e.name : "unknown");
    return "unavailable";
  }
}

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Who to rate-limit: a verified signed-in user, otherwise the hashed client IP.
async function callerKey(req: Request, admin: ReturnType<typeof serviceClient>): Promise<string> {
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const parts = token.split(".");
  if (parts.length === 3) {
    try {
      const payload = JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")));
      if (payload?.role === "authenticated") {
        const { data } = await admin.auth.getUser(token);
        if (data?.user) return `user:${data.user.id}`;
      }
    } catch { /* not a user token */ }
  }
  const ip = (req.headers.get("x-forwarded-for") ?? req.headers.get("cf-connecting-ip") ?? "unknown")
    .split(",")[0].trim();
  return `ip:${(await sha256(`search-parse:${ip}`)).slice(0, 32)}`;
}

// In-memory backup limiter (per function instance) if the database limiter is unavailable.
const memHits = new Map<string, { window: number; hits: number }>();
function memLimit(key: string): boolean {
  const window = Math.floor(Date.now() / (RATE_WINDOW_S * 1000));
  const cur = memHits.get(key);
  const hits = cur && cur.window === window ? cur.hits + 1 : 1;
  memHits.set(key, { window, hits });
  if (memHits.size > 5000) memHits.clear();
  return hits <= RATE_LIMIT;
}

async function withinLimit(admin: ReturnType<typeof serviceClient>, key: string): Promise<boolean> {
  const { data, error } = await admin.rpc("hit_rate_limit", {
    p_bucket: "search-parse", p_key: key, p_limit: RATE_LIMIT, p_window_seconds: RATE_WINDOW_S,
  });
  if (error) return memLimit(key);
  return data === true;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ ok: false, error: "method_not_allowed" }, 405);

  let q: string;
  try {
    const body = await req.json();
    if (typeof body?.q !== "string") return json({ ok: false, error: "bad_input" }, 400);
    q = normalize(body.q);
  } catch {
    return json({ ok: false, error: "bad_input" }, 400);
  }

  const skip = skipReason(q);
  if (skip) {
    const reply: Reply = { ...keywordFallback(skip === "empty" ? "" : q), tags: [], item_name: null,
      source: "skipped", fallback: false, reason: skip };
    return json(reply);
  }

  const admin = serviceClient();
  const qKey = q.toLowerCase();

  const cached = await admin.rpc("search_parse_cache_get", { p_q_norm: qKey });
  if (!cached.error && cached.data) {
    return json({ ...(cached.data as Parsed), source: "cache", fallback: false } satisfies Reply);
  }

  if (!(await withinLimit(admin, await callerKey(req, admin)))) {
    return json({ ...keywordFallback(q), source: "fallback", fallback: true, reason: "rate_limited" } satisfies Reply);
  }

  const ai = await callAI(q);
  if (ai === "timeout" || ai === "unavailable") {
    return json({ ...keywordFallback(q), source: "fallback", fallback: true,
      reason: ai === "timeout" ? "timeout" : "ai_unavailable" } satisfies Reply);
  }

  await admin.rpc("search_parse_cache_put", { p_q_norm: qKey, p_result: ai, p_model: MODEL });
  return json({ ...ai, source: "ai", fallback: false } satisfies Reply);
});
