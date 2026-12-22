/**
 * One schema-constrained chat call to an Ollama model. Jobs run one at a time, so a hung
 * call must time out rather than block the queue; the default leaves room for a cold model
 * load on a slow CPU and for waiting behind another service's request on a shared Ollama.
 */
export type ChatJson = (system: string, user: string, schema: object) => Promise<unknown>;

export interface OllamaOptions {
  apiKey?: string;
  timeoutMs?: number;
}

export function ollamaHeaders(apiKey?: string): Record<string, string> {
  return { "Content-Type": "application/json", ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}) };
}

export function ollamaChat(ollamaUrl: string, model: string, { apiKey, timeoutMs = 600_000 }: OllamaOptions = {}): ChatJson {
  return async (system, user, schema) => {
    const response = await fetch(`${ollamaUrl}/api/chat`, {
      method: "POST",
      headers: ollamaHeaders(apiKey),
      signal: AbortSignal.timeout(timeoutMs),
      // Bun gives up on a silent connection after five minutes by itself.
      timeout: false,
      body: JSON.stringify({
        model,
        stream: false,
        think: false,
        format: schema,
        options: { temperature: 0 },
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
    });
    if (!response.ok) throw new Error(`Ollama (${model}) answered ${response.status}: ${await response.text()}`);
    const body = (await response.json()) as { message: { content: string } };
    return JSON.parse(body.message.content);
  };
}

/**
 * Makes sure Ollama has the model, retrying while Ollama is still starting. A shared
 * Ollama manages its own models and refuses the download with 403; that is final.
 */
export async function ensureModel(ollamaUrl: string, model: string, apiKey?: string, retryMs = 10_000): Promise<void> {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(`${ollamaUrl}/api/pull`, {
        method: "POST",
        headers: ollamaHeaders(apiKey),
        body: JSON.stringify({ model, stream: false }),
        timeout: false,
      });
      if (response.status === 403) {
        console.log(`${ollamaUrl} manages its own models, not downloading ${model}`);
        return;
      }
      if (!response.ok) throw new Error(`${response.status} ${await response.text()}`);
      console.log(`Model ${model} is ready`);
      return;
    } catch (error) {
      if (attempt % 10 === 1) console.error(`Model ${model} not ready yet (${(error as Error).message}), retrying`);
      await Bun.sleep(retryMs);
    }
  }
}
