import { describe, expect, it } from "vitest";
import { HermesHttpTransport } from "./hermes-http-transport";

describe("HermesHttpTransport", () => {
  it("sends the adapter request to the configured Hermes endpoint", async () => {
    let captured: { input: string; init: unknown } | undefined;
    const transport = new HermesHttpTransport(
      "http://127.0.0.1:8642",
      () => "synthetic-api-key",
      async (input, init) => {
        captured = { input, init };
        return {
          status: 200,
          headers: { get: (name: string) => (name === "x-hermes-session-id" ? "api-1" : null) },
          json: async () => ({ id: "resp-1", choices: [{ message: { content: "ok" } }] }),
        };
      }
    );

    const result = await transport.submitChat(
      { model: "synthetic-model", messages: [{ role: "user", content: "synthetic" }], stream: false },
      { authorization: "Bearer synthetic-api-key", idempotencyKey: "pca-key-1" }
    );

    expect(captured).toEqual({
      input: "http://127.0.0.1:8642/v1/chat/completions",
      init: {
        method: "POST",
        headers: {
          Authorization: "Bearer synthetic-api-key",
          "Content-Type": "application/json",
          "Idempotency-Key": "pca-key-1",
        },
        body: JSON.stringify({
          model: "synthetic-model",
          messages: [{ role: "user", content: "synthetic" }],
          stream: false,
        }),
      },
    });
    expect(result).toEqual({
      status: 200,
      headers: { "x-hermes-session-id": "api-1" },
      body: { id: "resp-1", choices: [{ message: { content: "ok" } }] },
    });
  });

  it("resolves the key at request time and refuses an empty key", async () => {
    let calls = 0;
    const transport = new HermesHttpTransport("https://hermes.invalid", async () => {
      calls += 1;
      return "";
    }, async () => {
      throw new Error("must not call fetch");
    });

    await expect(
      transport.submitChat(
        { model: "synthetic-model", messages: [{ role: "user", content: "synthetic" }], stream: false },
        { authorization: "Bearer unused", idempotencyKey: "pca-key-2" }
      )
    ).rejects.toThrow("Hermes API key is unavailable");
    expect(calls).toBe(1);
  });
});
