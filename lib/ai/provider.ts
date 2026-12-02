import "server-only";

/**
 * Buhari AI provider layer — NVIDIA's OpenAI-compatible API via plain fetch (no SDK: two endpoints, zero extra dependency).
 * Server-only. Models are tried in order; each attempt has its own timeout.
 */
const BASE = "https://integrate.api.nvidia.com/v1";
export const EMBED_DIM = 2048;
const EMBED_TIMEOUT_MS = 20_000;
const CHAT_FIRST_TOKEN_MS = 8_000;

export class AiError extends Error {
  constructor(public code: "no_key" | "timeout" | "http" | "empty" | "all_failed", message: string, public status?: number) {
    super(message);
    this.name = "AiError";
  }
}

const list = (v: string | undefined, d: string[]) => {
  const l = v?.split(",").map((s) => s.trim()).filter(Boolean) ?? [];
  return l.length ? l : d;
};
export const chatModels = () => list(process.env.AI_CHAT_MODELS, ["nvidia/nemotron-3-ultra-550b-a55b", "mistralai/mistral-large-4-1t-a52b"]);
export const embedModels = () => list(process.env.AI_EMBED_MODEL, ["nvidia/nemotron-3.5-embed-1b"]);

function headers() {
  const key = process.env.NVIDIA_API_KEY;
  if (!key) throw new AiError("no_key", "NVIDIA_API_KEY is not set");
  return { authorization: `Bearer ${key}`, "content-type": "application/json" };
}

async function post(path: string, body: unknown, signal: AbortSignal) {
  const res = await fetch(`${BASE}${path}`, { method: "POST", headers: headers(), body: JSON.stringify(body), signal });
  if (!res.ok) throw new AiError("http", `AI request failed (${res.status})`, res.status);
  return res;
}

/** Embed texts (one call per model attempt). Returns vectors in input order. */
export async function embed(texts: string[], inputType: "passage" | "query"): Promise<number[][]> {
  if (!texts.length) return [];
  let last: unknown;
  for (const model of embedModels()) {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), EMBED_TIMEOUT_MS);
    try {
      const res = await post("/embeddings", { model, input: texts, input_type: inputType, encoding_format: "float", truncate: "END" }, ctl.signal);
      const json = (await res.json()) as { data?: { index: number; embedding: number[] }[] };
      const out = (json.data ?? []).sort((a, b) => a.index - b.index).map((d) => d.embedding);
      if (out.length !== texts.length) throw new AiError("empty", "Embedding response was incomplete");
      return out;
    } catch (e) {
      last = ctl.signal.aborted ? new AiError("timeout", `Embedding model ${model} timed out`) : e;
    } finally {
      clearTimeout(t);
    }
  }
  throw new AiError("all_failed", `All embedding models failed: ${(last as Error)?.message ?? "unknown"}`);
}

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

/**
 * Stream a chat answer. Falls through the model list if a model errors or sends no first token within 8 s.
 * Returns the model that answered and an async iterable of text deltas.
 */
export async function streamChat(messages: ChatMessage[], opts: { temperature?: number; maxTokens?: number } = {}): Promise<{ model: string; stream: AsyncGenerator<string> }> {
  let last: unknown;
  for (const model of chatModels()) {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), CHAT_FIRST_TOKEN_MS);
    try {
      const res = await post("/chat/completions", { model, messages, stream: true, temperature: opts.temperature ?? 0.2, max_tokens: opts.maxTokens ?? 1024, chat_template_kwargs: { enable_thinking: false } }, ctl.signal);
      const reader = res.body!.getReader();
      const dec = new TextDecoder();
      let buf = "";
      const next = async (): Promise<string | null> => {
        for (;;) {
          const nl = buf.indexOf("\n");
          if (nl >= 0) {
            const line = buf.slice(0, nl).trim();
            buf = buf.slice(nl + 1);
            if (!line.startsWith("data:")) continue;
            const data = line.slice(5).trim();
            if (data === "[DONE]") return null;
            try {
              const delta = JSON.parse(data).choices?.[0]?.delta?.content;
              if (delta) return delta as string;
            } catch { /* partial line, ignore */ }
            continue;
          }
          const { done, value } = await reader.read();
          if (done) return null;
          buf += dec.decode(value, { stream: true });
        }
      };
      const first = await next(); // the abort timer enforces the first-token deadline
      clearTimeout(t);
      if (first === null) throw new AiError("empty", `Model ${model} returned nothing`);
      async function* gen() {
        yield first!;
        for (let d = await next(); d !== null; d = await next()) yield d;
      }
      return { model, stream: gen() };
    } catch (e) {
      clearTimeout(t);
      last = ctl.signal.aborted ? new AiError("timeout", `Model ${model} gave no first token in time`) : e;
    }
  }
  throw new AiError("all_failed", `All chat models failed: ${(last as Error)?.message ?? "unknown"}`);
}
