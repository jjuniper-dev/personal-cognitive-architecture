# Governed Hermes–Codex–Claude Collaboration

**Status:** verified repository boundary, no Hermes runtime integration claimed
**Verified:** 2026-12-03
**Repository:** `personal-cognitive-architecture` at `b96ed7ec2962d32e4fb65b9ad7200c9b159ec5ff`

## Boundary

This repository contains PCA orchestration and collaboration contracts, but it
does not contain a component named Hermes or evidence that Hermes natively
dispatches external workers. Hermes must therefore be treated as an unverified
external coordination concept until a concrete implementation, interface, or
runtime endpoint is identified.

The absence claim is scoped to the repository and revision above. It is not a
claim about any separate Hermes installation or service.

## Supported collaboration surfaces

| Participant | Supported surface | Authority boundary |
|---|---|---|
| Codex | GitHub issue with `codex-task`, then PR-based work | Does not imply merge or deployment authority |
| Claude Code | Local `start_code_task`/ACP path; the bundled client spawns `claude-agent-acp` over stdio | Manual permission and local workspace boundary apply |
| PCA orchestrator/workflow | Explicit work package, dispatch, and evaluation contracts | Routes bounded work; material decisions remain subject to approval |
| Human operator | Work-package assignment, review, approval, and merge/deployment decisions | Final authority |

## Minimal governed path

```text
Human-approved work package
  → explicit route to Codex or Claude Code
  → bounded execution in the named repository/worktree
  → bot output with deliverables and verification evidence
  → Work Routing Evaluator: GO / NEEDS-REVISION / NO-GO
  → human review and normal GitHub merge/deployment controls
```

This path is auditable through the work-package fields, bot output, exact
repository/branch or worktree, tests, review state, and evaluator result. It
does not require Hermes to be a native worker broker.

## Required evidence before claiming Hermes integration

Do not describe Hermes as integrated until all of the following are identified
and verified:

1. Hermes implementation or service location and exact revision.
2. A documented input/output interface for submitting and receiving work.
3. Authentication, authorization, and approval boundaries.
4. A trace or audit identifier connecting the request, worker execution, and
   result.
5. A bounded synthetic verification with no production dispatch or credential
   changes.

Until then, use a paste-ready or manually initiated handoff between the
existing PCA/Codex/Claude surfaces and label it as such.

Current gate result and release exclusion: see
[`hermes-adapter-release-gate.md`](hermes-adapter-release-gate.md).

## Evidence sources

- `agents/agent-registry.md` lists Claude Code, Codex, WF-Dispatch, and the
  evaluator, but no Hermes actor.
- `tools/opencode-claude-acp/skill/ask-claude-code/SKILL.md` documents the
  local ACP bridge and its manual-permission boundary.
- `templates/work-package.json` defines the work package and bot-output shape.
- `agents/work-routing-evaluator.md` defines criterion-level evaluation and
  human/orchestrator consumption of the verdict.
- `AGENTS.md` requires explicit authority boundaries and verification before
  implementation claims.
