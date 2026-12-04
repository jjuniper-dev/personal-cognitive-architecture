export type PcaSensitivity = "public" | "internal" | "confidential" | "synthetic";

export interface PcaHermesRequest {
  pcaRequestId: string;
  pcaWorkPackageId: string;
  operation: string;
  input: string;
  sensitivity: PcaSensitivity;
  approvalRef: string;
  hermesSessionId?: string | null;
  idempotencyKey: string;
}

export interface HermesChatRequest {
  model: string;
  messages: Array<{ role: "user"; content: string }>;
  stream: false;
}

export interface HermesTransportResponse {
  status: number;
  headers: Record<string, string | undefined>;
  body: unknown;
}

export interface HermesTransport {
  submitChat(
    request: HermesChatRequest,
    headers: { authorization: string; idempotencyKey: string }
  ): Promise<HermesTransportResponse>;
}

export interface PcaHermesResult {
  pcaRequestId: string;
  pcaWorkPackageId: string;
  hermesSessionId: string;
  hermesResponseId: string;
  status: "completed";
  output: string;
  providerUsage: unknown;
  auditRef: string;
}

export type AuditOutcome =
  | "completed"
  | "rejected_before_dispatch"
  | "authorization_failed"
  | "hermes_request_rejected"
  | "hermes_execution_failed"
  | "correlation_missing"
  | "normalization_failed";

export class HermesAdapterError extends Error {
  constructor(
    public readonly outcome: Exclude<AuditOutcome, "completed">,
    message: string,
    public readonly httpStatus?: number
  ) {
    super(message);
    this.name = "HermesAdapterError";
  }
}

export class PcaHermesAdapter {
  constructor(
    private readonly transport: HermesTransport,
    private readonly apiKey: string,
    private readonly model = "hermes-agent",
    private readonly idFactory: () => string = () => crypto.randomUUID()
  ) {}

  async submit(request: PcaHermesRequest): Promise<PcaHermesResult> {
    this.validate(request);

    const response = await this.transport.submitChat(
      {
        model: this.model,
        messages: [{ role: "user", content: request.input }],
        stream: false,
      },
      {
        authorization: `Bearer ${this.apiKey}`,
        idempotencyKey: request.idempotencyKey,
      }
    );

    if (response.status === 401 || response.status === 403) {
      throw new HermesAdapterError(
        "authorization_failed",
        "Hermes authorization failed",
        response.status
      );
    }
    if (response.status >= 400) {
      throw new HermesAdapterError(
        response.status >= 500 ? "hermes_execution_failed" : "hermes_request_rejected",
        `Hermes request failed with HTTP ${response.status}`,
        response.status
      );
    }

    const body = response.body as {
      id?: unknown;
      choices?: Array<{ message?: { content?: unknown } }>;
      usage?: unknown;
    };
    const sessionId = response.headers["x-hermes-session-id"];
    const responseId = typeof body.id === "string" ? body.id : undefined;
    const output = body.choices?.[0]?.message?.content;

    if (!sessionId || !responseId) {
      throw new HermesAdapterError(
        "correlation_missing",
        "Hermes response did not include session and response identifiers"
      );
    }
    if (typeof output !== "string") {
      throw new HermesAdapterError("normalization_failed", "Hermes response had no text output");
    }

    return {
      pcaRequestId: request.pcaRequestId,
      pcaWorkPackageId: request.pcaWorkPackageId,
      hermesSessionId: sessionId,
      hermesResponseId: responseId,
      status: "completed",
      output,
      providerUsage: body.usage ?? null,
      auditRef: `audit-${this.idFactory()}`,
    };
  }

  private validate(request: PcaHermesRequest): void {
    const required: Array<[keyof PcaHermesRequest, unknown]> = [
      ["pcaRequestId", request.pcaRequestId],
      ["pcaWorkPackageId", request.pcaWorkPackageId],
      ["operation", request.operation],
      ["input", request.input],
      ["sensitivity", request.sensitivity],
      ["approvalRef", request.approvalRef],
      ["idempotencyKey", request.idempotencyKey],
    ];
    if (required.some(([, value]) => typeof value !== "string" || value.length === 0)) {
      throw new HermesAdapterError(
        "rejected_before_dispatch",
        "PCA request is missing a required field"
      );
    }
  }
}
