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
| `jjuniper-dev/personal-cognitive-architecture` | `main` @ `9a6ba1b` | case-insensitive full-text search of all tracked files | Only match is the PR #59 boundary doc, which states no Hermes component exists |
| `jjuniper-dev/pca` | default branch @ `4ce6738` | case-insensitive full-text search of all tracked files | No matches in code, config, workflows, or docs |
| `jjuniper-dev/pca-host-evidence` | empty repository (no commits) | clone and branch listing | No content to search |
| GitHub issues/PRs in the three repos above | as of 2026-12-03 | issue search for `hermes` | `personal-cognitive-architecture` #59, #60; `pca` #1356 |

### Authorized host inventory

On 2026-12-03, a read-only inventory of the authorized host
`James-Ryzen-5600-PC` (`client@100.74.176.56`) found:

| Artifact | Evidence | Qualification |
|---|---|---|
| Docker image | `nousresearch/hermes-agent` with immutable ID/digest `sha256:e02c561e146cb9189ffaea3d6e9ff545abec6659400e96d6edf9e4d3897f26e9` | Candidate Hermes artifact; no usable version tag |
| Image metadata | Created `2026-11-28T02:12:11Z`, platform `linux/amd64` | Identity and location verified; no interface proven |
| Runtime state | No matching Windows process, service, scheduled task, or Docker container | Image is not evidence of a running adapter |

The image was inspected without starting it. No interface, authentication or
authorization contract, correlation/audit behavior, or synthetic handoff was
verified from this inventory.

`pca` #1356 mentions Hermes only as an external design influence (learned
skills, persistent experience, provider portability). It does not describe a
Hermes implementation, endpoint, or adapter in PCA.

### Not covered by this check

- Non-default branches of `jjuniper-dev/pca` (100+ branches) were not searched.
- Hosts other than the authorized Ryzen host were not inspected. A Hermes
  installation outside the searched repositories and this host cannot be
  ruled in or out.

## Gate criteria

| # | Criterion | Result | Evidence |
|---|---|---|---|
| 1 | Hermes implementation or service, exact version/revision, and runtime location identified | **PARTIAL**: candidate image and immutable revision identified on the Ryzen host; no version tag or running adapter verified | Authorized host inventory above |
| 2 | Submission and result interface documented, including failure behaviour and correlation/audit identifiers | **BLOCKED**: candidate image has not established an adapter interface | None |
| 3 | Authentication and authorization boundaries verified, without adding or exposing credentials | **BLOCKED**: no adapter interface or auth contract identified | None |
| 4 | One bounded synthetic handoff run (no production dispatch, external communication, or durable personal-data writes) | **NOT RUN**: no running adapter or interface is available to exercise safely | None |
| 5 | Result recorded in release documentation, with Hermes excluded from release claims until 1 to 4 pass | **PASS** | This document |

## Re-qualification path

To reopen this gate, resolve the candidate image into a named Hermes version
and a documented adapter interface, then work criteria 2 to 4 in order,
recording each result and its evidence in the table above. Guardrails from #60
continue to apply: documentation and synthetic verification only, and no Vault,
broker, credential, deployment, or production workflow changes.
