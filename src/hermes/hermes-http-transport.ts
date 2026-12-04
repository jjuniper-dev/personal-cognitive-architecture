import type {
  HermesChatRequest,
  HermesTransport,
  HermesTransportResponse,
} from "./pca-hermes-adapter";

export interface HermesFetchResponse {
  status: number;
  headers: {
    get(name: string): string | null;
  };
  json(): Promise<unknown>;
}

export type HermesFetch = (
  input: string,
  init: {
    method: "POST";
    headers: Record<string, string>;
    body: string;
  }
) => Promise<HermesFetchResponse>;

export class HermesHttpTransport implements HermesTransport {
  private readonly endpoint: string;

  constructor(
    baseUrl: string,
    private readonly apiKeyProvider: () => string | Promise<string>,
    private readonly fetchImpl: HermesFetch = (globalThis.fetch as HermesFetch)
  ) {
    const url = new URL(baseUrl);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      throw new Error("Hermes endpoint must use HTTP or HTTPS");
    }
    this.endpoint = `${url.toString().replace(/\/$/, "")}/v1/chat/completions`;
  }

  async submitChat(
    request: HermesChatRequest,
    headers: { authorization: string; idempotencyKey: string }
  ): Promise<HermesTransportResponse> {
    const apiKey = await this.apiKeyProvider();
    if (!apiKey) {
      throw new Error("Hermes API key is unavailable");
    }

    const response = await this.fetchImpl(this.endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": headers.idempotencyKey,
      },
      body: JSON.stringify(request),
    });

    let body: unknown = {};
    try {
      body = await response.json();
    } catch {
      // The adapter will classify a non-JSON success as normalization failure.
    }

    return {
      status: response.status,
      headers: {
        "x-hermes-session-id": response.headers.get("x-hermes-session-id") ?? undefined,
      },
      body,
    };
  }
}
