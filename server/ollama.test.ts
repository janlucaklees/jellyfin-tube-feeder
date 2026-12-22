import { afterEach, describe, expect, test } from "bun:test";
import { ensureModel, ollamaChat } from "./ollama";

let server: ReturnType<typeof Bun.serve> | undefined;
afterEach(() => server?.stop(true));

/** A stand-in Ollama that records who asked for what. */
function ollama(answer: (path: string) => Response) {
  const calls: { path: string; key: string | null }[] = [];
  server = Bun.serve({
    port: 0,
    fetch(request) {
      const path = new URL(request.url).pathname;
      calls.push({ path, key: request.headers.get("authorization") });
      return answer(path);
    },
  });
  return { url: `http://127.0.0.1:${server.port}`, calls };
}

const chatAnswer = () => Response.json({ message: { content: '{"title":"Lied"}' } });

describe("ollamaChat", () => {
  test("sends the key to a shared Ollama", async () => {
    const { url, calls } = ollama(chatAnswer);
    expect(await ollamaChat(url, "m", { apiKey: "secret" })("s", "u", {})).toEqual({ title: "Lied" });
    expect(calls).toEqual([{ path: "/api/chat", key: "Bearer secret" }]);
  });

  test("sends no key when there is none", async () => {
    const { url, calls } = ollama(chatAnswer);
    await ollamaChat(url, "m")("s", "u", {});
    expect(calls[0]!.key).toBeNull();
  });
});

describe("ensureModel", () => {
  test("stops asking when the server manages its own models", async () => {
    const { url, calls } = ollama(() => new Response("", { status: 403 }));
    await ensureModel(url, "m", "secret", 1);
    expect(calls).toEqual([{ path: "/api/pull", key: "Bearer secret" }]);
  });

  test("keeps trying while Ollama is still starting", async () => {
    let starting = 2;
    const { url, calls } = ollama(() => (starting-- > 0 ? new Response("", { status: 503 }) : Response.json({ status: "success" })));
    await ensureModel(url, "m", undefined, 1);
    expect(calls).toHaveLength(3);
  });
});
