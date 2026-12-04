# Proposed PCA–Hermes Adapter Contract

**Status:** PROPOSED; not implemented or release-qualified
**Tracking issue:** #60
**Related:** [`hermes-adapter-release-gate.md`](hermes-adapter-release-gate.md)

This document defines the smallest contract a future PCA adapter must satisfy
to submit one bounded work request to the verified Hermes v0.23.5 API. It is a
contract proposal, not evidence that PCA currently has an adapter.

## Boundary

PCA remains the authority for intake, validation, routing policy, approval,
durable audit, and release claims. Hermes is a subordinate execution service.
The adapter must not infer approval, dispatch production work, access Vault or
brokers, or write directly to PCA stores.

The first implementation target is the Hermes OpenAI-compatible API at a
configured loopback or explicitly authorized private endpoint. The verified
runtime uses the pinned image digest recorded in the release gate. The API must
be enabled with `API_SERVER_ENABLED`, `API_SERVER_KEY`, `API_SERVER_HOST`, and
`API_SERVER_PORT`; credentials remain outside the repository.

## Request envelope

The adapter accepts a validated PCA work package and sends only the minimum
synthetic or approved task content required for the selected Hermes operation.
The proposed envelope is:

```json
{
  "pca_request_id": "pca-<uuid>",
  "pca_work_package_id": "wp-<uuid>",
  "operation": "synthetic_handoff",
  "input": "validated task text",
  "sensitivity": "synthetic",
  "approval_ref": "human-approval-<id>",
  "hermes_session_id": null,
  "idempotency_key": "pca-<uuid>"
}
```

The adapter maps `input` to the Hermes request message, sends
`Idempotency-Key`, and retains the PCA identifiers locally for audit. It must
reject missing request, work-package, operation, approval, or sensitivity
fields before contacting Hermes.

## Result envelope

The adapter normalizes a successful Hermes response into:

```json
{
  "pca_request_id": "pca-<uuid>",
  "pca_work_package_id": "wp-<uuid>",
  "hermes_session_id": "api-<id>",
  "hermes_response_id": "resp-<id>",
  "status": "completed",
  "output": "validated result text",
  "provider_usage": null,
  "audit_ref": "audit-<uuid>"
}
```

`hermes_session_id` comes from `X-Hermes-Session-Id` when present. A response
or run identifier must be captured when Hermes provides one. `audit_ref` is a
PCA-generated identifier linking the request, Hermes result, policy decision,
and normalized outcome; it is not supplied by Hermes and must not be guessed.

## Authentication and authorization

- PCA reads the Hermes API key only from approved runtime secret handling; it
  never logs, commits, or returns the key.
- The adapter sends `Authorization: Bearer <runtime-secret>` only to the
  configured Hermes origin.
- Hermes bearer-auth failure (`401`) is a hard failure and produces no PCA
  success result.
- Endpoint, model, provider, and tool permissions are configuration, not user
  input. The adapter must not allow a request to override them without a
  separate approved policy.
- No production dispatch, external communication, Vault/broker access, or
  durable personal-data write is permitted in the first implementation.

## Failure and retry behavior

| Condition | Adapter behavior | Audit result |
|---|---|---|
| PCA validation or approval failure | Reject before Hermes call | `rejected_before_dispatch` |
| Hermes `401` or authorization failure | Stop; do not retry automatically | `authorization_failed` |
| Timeout or transport failure | Bounded retry only with the same idempotency key; otherwise stop | `transport_failed` or `retry_exhausted` |
| Hermes `4xx` validation failure | Stop and preserve response code/body summary without secrets | `hermes_request_rejected` |
| Hermes `5xx` or provider failure | Bounded retry policy; no claim of completion | `hermes_execution_failed` |
| Missing session/response correlation | Treat as failed verification | `correlation_missing` |
| Valid response with malformed result | Quarantine result for human review | `normalization_failed` |

Retries must never change the PCA request ID or idempotency key. The adapter
must not treat an HTTP 200 response as success if Hermes marks the response
partial, failed, or incomplete.

## Audit record

For each attempt, PCA must record: request ID, work-package ID, approval
reference, adapter revision, Hermes image digest, endpoint label (not secret),
request timestamp, idempotency key, Hermes session/response/run identifiers,
HTTP status, normalized outcome, retry count, and teardown/result timestamp.
Request text and result text follow PCA sensitivity policy and are not copied
into public release documentation.

## Verification required before implementation claim

1. Implement the contract behind an in-memory or local mock seam.
2. Run one synthetic PCA-originated request through the adapter to Hermes and
   back, with no external network or durable personal-data writes.
3. Verify the PCA request ID, Hermes session/response ID, idempotency key, and
   audit reference are linked in the evidence.
4. Exercise at least authorization failure, timeout, and malformed-result
   paths.
5. Obtain human review before changing any release claim or closing #60.

Until these checks pass, this contract must not be described as a deployed PCA
adapter or Hermes integration.
