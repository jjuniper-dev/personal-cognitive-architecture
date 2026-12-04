import { describe, expect, it } from "vitest";
import {
  HermesAdapterError,
  PcaHermesAdapter,
  HermesTransport,
  PcaHermesAuditRecord,
} from "./pca-hermes-adapter";

const request = {
  pcaRequestId: "pca-req-1",
  pcaWorkPackageId: "wp-1",
  operation: "synthetic_handoff",
  input: "PCA_SYNTHETIC_HANDOFF_20261203",
  sensitivity: "synthetic" as const,
  approvalRef: "human-approval-1",
  hermesSessionId: null,
  idempotencyKey: "pca-idempotency-1",
};

describe("PcaHermesAdapter", () => {
  it("maps a PCA request and normalizes a correlated Hermes result", async () => {
    const calls: unknown[] = [];
    const audits: PcaHermesAuditRecord[] = [];
    const transport: HermesTransport = {
      async submitChat(payload, headers) {
        calls.push({ payload, headers });
        return {
          status: 200,
          headers: { "x-hermes-session-id": "api-session-1" },
          body: {
            id: "chatcmpl-synthetic-1",
            choices: [{ message: { content: "synthetic-hermes-ok" } }],
            usage: { total_tokens: 2 },
          },
        };
      },
    };

    const adapter = new PcaHermesAdapter(
      transport,
      "synthetic-api-key",
      "synthetic-model",
      () => "audit-1",
      { record: (audit) => audits.push(audit) }
    );
    const result = await adapter.submit(request);

    expect(result).toEqual({
      pcaRequestId: "pca-req-1",
      pcaWorkPackageId: "wp-1",
      hermesSessionId: "api-session-1",
      hermesResponseId: "chatcmpl-synthetic-1",
      status: "completed",
      output: "synthetic-hermes-ok",
      providerUsage: { total_tokens: 2 },
      auditRef: "audit-audit-1",
    });
    expect(calls[0]).toEqual({
      payload: {
        model: "synthetic-model",
        messages: [{ role: "user", content: "PCA_SYNTHETIC_HANDOFF_20261203" }],
        stream: false,
      },
      headers: {
        authorization: "Bearer synthetic-api-key",
        idempotencyKey: "pca-idempotency-1",
      },
    });
    expect(audits[0]).toMatchObject({
      auditRef: "audit-audit-1",
      pcaRequestId: "pca-req-1",
      pcaWorkPackageId: "wp-1",
      approvalRef: "human-approval-1",
      idempotencyKey: "pca-idempotency-1",
      outcome: "completed",
      hermesSessionId: "api-session-1",
      hermesResponseId: "chatcmpl-synthetic-1",
      httpStatus: 200,
      retryCount: 0,
    });
  });

  it("rejects before dispatch when approval is missing", async () => {
    const transport: HermesTransport = {
      async submitChat() {
        throw new Error("must not dispatch");
      },
    };
    const adapter = new PcaHermesAdapter(transport, "synthetic-api-key");

    await expect(adapter.submit({ ...request, approvalRef: "" })).rejects.toMatchObject({
      outcome: "rejected_before_dispatch",
    } satisfies Partial<HermesAdapterError>);
  });

  it("maps Hermes authorization failure without exposing the key", async () => {
    const audits: PcaHermesAuditRecord[] = [];
    const transport: HermesTransport = {
      async submitChat() {
        return { status: 401, headers: {}, body: { error: "gateway_auth_failed" } };
      },
    };
    const adapter = new PcaHermesAdapter(
      transport,
      "synthetic-api-key",
      "hermes-agent",
      () => "audit-auth",
      { record: (audit) => audits.push(audit) }
    );

    await expect(adapter.submit(request)).rejects.toMatchObject({
      outcome: "authorization_failed",
      httpStatus: 401,
    });
    expect(audits[0]).toMatchObject({
      auditRef: "audit-audit-auth",
      outcome: "authorization_failed",
      httpStatus: 401,
    });
  });
});
