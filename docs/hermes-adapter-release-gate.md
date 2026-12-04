# Hermes Adapter Release Gate

**Status:** NOT QUALIFIED. Hermes is excluded from all PCA release claims.
**Tracking issue:** #60
**Checked:** 2026-12-03
**Related:** [`hermes-codex-claude-collaboration.md`](hermes-codex-claude-collaboration.md) (PR #59)

## Release claim

No PCA release, readiness statement, or architecture document may claim Hermes
integration, Hermes dispatch, or a Hermes adapter until every gate criterion
below is marked PASS with linked evidence. The existing Codex/Claude handoff
path is not evidence of Hermes integration and does not satisfy any criterion.

## Search scope and method

| Source | Revision / state | Method | Result |
|---|---|---|---|
| `jjuniper-dev/personal-cognitive-architecture` | `main` @ `c977774` | case-insensitive full-text search of all tracked files | Hermes release-gate documentation is present; no PCA Hermes adapter implementation |
| `jjuniper-dev/pca` | default branch @ `4ce6738` | case-insensitive full-text search of all tracked files | No matches in code, config, workflows, or docs |
| `jjuniper-dev/pca-host-evidence` | empty repository (no commits) | clone and branch listing | No content to search |
| GitHub issues/PRs in the three repos above | as of 2026-12-03 | issue search for `hermes` | `personal-cognitive-architecture` #59, #60, #61, #62; `pca` #1356 |

### Authorized host inventory

On 2026-12-03, a read-only inventory of the authorized host
`James-Ryzen-5600-PC` (`client@100.74.176.56`) found:

| Artifact | Evidence | Qualification |
|---|---|---|
| Docker image | `nousresearch/hermes-agent` with immutable ID/digest `sha256:e02c561e146cb9189ffaea3d6e9ff545abec6659400e96d6edf9e4d3897f26e9` | Docker Hub maps this linux/amd64 digest to Hermes Agent `v0.23.5` |
| Image metadata | Created `2026-11-28T02:12:11Z`, platform `linux/amd64` | Identity, version, and location verified |
| Runtime state | No persistent Windows process, service, scheduled task, or container | Only an approved temporary test container was started and removed |

The image digest/version mapping is verified against the official Docker Hub
manifest for `v0.23.5`. The official Hermes documentation describes ACP
JSON-RPC over stdio, the TUI gateway JSON-RPC/WebSocket protocol, and the
OpenAI-compatible HTTP/SSE API, but a PCA adapter mapping is not established.

### Pinned-image interface reconciliation

The official `v0.23.5` source tag contains `gateway/platforms/api_server.py`,
and the tagged API-server documentation specifies the OpenAI-compatible HTTP
surface on port `8642`. The documented enablement mechanism is environment
configuration (`API_SERVER_ENABLED`, `API_SERVER_KEY`, `API_SERVER_HOST`, and
`API_SERVER_PORT`) before starting the gateway; a YAML-only configuration did
not establish the endpoint in the first retry.

A fresh disposable run using those environment variables returned `GET
/health` HTTP 200 and reported Hermes Agent `v0.23.5`. The image's default
interactive lifecycle was unsuitable for the test; the documented supervised
`gateway run` form provided a stable headless runtime. A local mock-provider
handoff then returned HTTP 200 with `synthetic-hermes-ok` and Hermes session
header `X-Hermes-Session-Id: api-f06a487dd67ece7d`. The interface and bounded
runtime seam are identified, but a PCA adapter mapping and end-to-end PCA audit
correlation remain unverified.

The proposed PCA-side request, result, authorization, failure, and audit
contract is documented in
[`hermes-pca-adapter-contract.md`](hermes-pca-adapter-contract.md). It remains
unimplemented and does not change the release gate.

`pca` #1356 mentions Hermes only as an external design influence (learned
skills, persistent experience, provider portability). It does not describe a
Hermes implementation, endpoint, or adapter in PCA.

### Not covered by this check

- Non-default branches of `jjuniper-dev/pca` (100+ branches) were not searched.
- Hosts other than the authorized Ryzen host were not inspected. A Hermes
  installation outside the searched repositories and this host cannot be
  ruled in or out.

### Bounded runtime test

An approved temporary container was run from the pinned digest with
`--network none`, no host volume, no published port, no credentials, and a
1 GB memory cap. It was removed after the test.

| Check | Result |
|---|---|
| Gateway startup | PASS: gateway ran under s6 supervision |
| `GET /health` | PASS: HTTP 200; `platform: hermes-agent`; `version: 0.23.5` |
| Unauthenticated `GET /v1/capabilities` | PASS: HTTP 401 `gateway_auth_failed` |
| Provider/model handoff | NOT RUN: logs reported `nous_auth_missing`; no credentials were supplied |
| Environment-variable configuration retry | PASS: supervised `gateway run` exposed `/health` HTTP 200 and completed one local mock-provider handoff; the temporary container was removed |
| Synthetic handoff | PASS: `POST /v1/chat/completions` returned HTTP 200 with `synthetic-hermes-ok`; the mock received marker `PCA_SYNTHETIC_HANDOFF_20261203`; Hermes returned session header `X-Hermes-Session-Id: api-f06a487dd67ece7d` |

No external communication or durable personal-data write was possible in this
test. Evidence is recorded in issue #60.

## Gate criteria

| # | Criterion | Result | Evidence |
|---|---|---|---|
| 1 | Hermes implementation or service, exact version/revision, and runtime location identified | **PASS**: Hermes Agent `v0.23.5`, immutable image digest, and Ryzen Docker location verified | Authorized host inventory above; official Docker Hub manifest |
| 2 | Submission and result interface documented, including failure behaviour and correlation/audit identifiers | **PARTIAL**: the tagged OpenAI-compatible HTTP interface, failure behavior, and Hermes session correlation are verified; PCA adapter mapping and end-to-end PCA audit correlation are not verified | Tagged v0.23.5 API-server docs; synthetic handoff above |
| 3 | Authentication and authorization boundaries verified, without adding or exposing credentials | **PARTIAL**: API bearer-auth rejection is verified; configured provider authorization is not present or tested | Runtime test above |
| 4 | One bounded synthetic handoff run (no production dispatch, external communication, or durable personal-data writes) | **PASS**: supervised isolated gateway submitted one marked request to a local mock and returned `synthetic-hermes-ok`; no credentials or external network were used | Synthetic handoff above; issue #60 evidence |
| 5 | Result recorded in release documentation, with Hermes excluded from release claims until 1 to 4 pass | **PASS** | This document |

## Re-qualification path

To progress this gate, define the PCA adapter mapping against the tagged
v0.23.5 API-server protocol and document the real deployment authorization
boundary. Then connect the PCA request, Hermes session/run, provider result,
and PCA audit record in a further synthetic test. Record request/session IDs,
failure behavior, and result correlation in the table above. Guardrails from #60
continue to apply: documentation and synthetic verification only, and no Vault,
broker, credential, deployment, or production workflow changes.
