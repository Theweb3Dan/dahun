# Dáhùn — Critical results, answered

**Pitch one-pager · Atlassian Codegeist 2026 · Specialized Industries
(healthcare) · Rovo Agents + Atlassian MCP bonus tracks**
Visual version: `assets/pitch-onepager.png` (1600×2000).

Dáhùn means "answer" or "respond" in Yoruba. In a laboratory, a
critical result isn't safe until somebody answers for it.

## The problem

In many small labs, the critical-result handoff is a phone call and a
paper log. If nobody picks up — or the value is heard wrong — the
result sits unanswered while the clock runs, and nobody can see it.
There is no shared, visible record of who was asked, who answered, or
how long the result waited.

## The product

Dáhùn is a Forge app for Jira that makes sure every critical result
tracked in Jira gets answered:

- An **acknowledgement clock** starts when the result is raised; the
  responsible clinician role and the backup are named immediately,
  with the lab SOP one click away in Confluence.
- A human must **read back the exact value** to acknowledge. The match
  is deterministic code — a wrong read-back is refused, recorded, and
  the loop stays open. There is no click-to-dismiss.
- If nobody answers, the loop **auto-escalates**: 15 minutes to the
  backup role, 30 minutes to the duty manager (per-loop thresholds are
  configurable), evaluated on every read and by a five-minute
  scheduled sweep.
- An **open-loops dashboard** shows longest-waiting first, breaches,
  median acknowledgement time, and a one-click audit export.
- A **Rovo agent** (same read-only actions exposed as **MCP tools**)
  reports open loops and escalation ownership.

## How the loop closes

1. **01 · Clock starts** — result raised in Jira; clock and owner
   roles named immediately.
2. **02 · Human read-back** — clinician reads back the exact value;
   wrong value, loop stays open.
3. **03 · Auto-escalation** — 15 min to backup, 30 min to duty
   manager, background sweep included.
4. **04 · Closed + logged** — correct read-back closes the loop; every
   step lands in an audit timeline and export.

## The safety rule

> **The agent reports. The human answers.**

Rovo and MCP are read-only by construction (GET actions only). There
is no acknowledge action for an agent to call, and the core logic
refuses non-human actors. Fictional sample IDs only in demo data; no
patient names anywhere. Dáhùn is not a LIMS or EHR replacement, makes
no diagnosis and no clinical decisions, and sends no external
SMS/paging — it is the acknowledgement layer for teams already
tracking work in Jira.

## Category + bonus fit

- **Apps for Specialized Industries (healthcare)** — a laboratory
  workflow problem with a ticking-clock demo.
- **Best Agents (Rovo)** and **Best App with Atlassian MCP** — the same
  two read-only actions serve both, with a deterministic refusal when
  asked to acknowledge.

## Built from the bench

Daniel Okeke is a Laboratory Science student building for the labs he
trains in — the read-back discipline, escalation ladder and
sample-ID-only rule come from real bench practice, not a generic
ticketing template.

## Honest status

Forge scaffold built and unit/integration tested (**62 tests
passing**, including mocked-KVS integration tests for seeding,
evaluate-on-read escalation, resolver read-back paths and agent
report/refusal). Design mocks, concept poster, landing page and demo
script are done. **Live deploy is next**: it needs Daniel's Atlassian
account/site, then `forge login → register → lint → deploy → install`
and live verification before the final demo video is recorded.
Submission deadline: **Tuesday 22 Dec 2026, 9:00pm WAT**.
