# Judge FAQ — Dáhùn

**Dáhùn — Critical results, answered.** Short, honest answers to the
questions we expect. Anything not yet live says so.

## Why Jira? Isn't this a hospital-system problem?

The result already lives in a lab system; the *answering* often
doesn't. In many small labs the critical-value handoff is a phone call
and a paper log — invisible to everyone else, with no clock and no
named next owner. Hospital operations and lab teams already track
work in Jira. Dáhùn puts the acknowledgement loop where that work is
tracked: issue panel for the moment of action, project page for
oversight, Confluence SOP linked from the loop. It complements the
LIS/EHR; it does not replace either.

## Why not build a LIMS instead?

Because the gap isn't analysis — analysers flag critical values fine.
The gap is the human handoff afterwards. A LIMS is also a regulated,
years-long product; an acknowledgement layer with a clock, a read-back
and an escalation ladder is buildable, testable, and honest in scope.
Dáhùn states plainly: not a LIMS, not an EHR, no diagnosis.

## What patient data does it hold?

None by design. There is no field for a patient name or identifier.
Loops carry a fictional sample ID (e.g. `SMP-8841`), analyte, value,
unit, responsible/backup/duty-manager **roles**, timestamps,
thresholds, an optional SOP link, read-back attempts and a timeline.
Demo data is fictional and labelled fictional. Full detail:
`docs/PRIVACY-SECURITY.md`.

## Can the AI agent acknowledge a result?

No — and not because the prompt says so. Three layers: (1) there is
no acknowledge/close action for the Rovo agent or MCP clients to call
— both exposed actions are GET-only; (2) the core logic refuses any
non-human actor; (3) the resolver takes the acknowledging actor from
the signed-in human's context. Ask the agent to acknowledge and it
refuses: *"The agent reports. The human answers."* Read-back matching
itself is deterministic code; no LLM judges a match.

## How reliable is escalation if nobody has the panel open?

Two paths, one code path: escalation is evaluated on every read, and
a Forge `scheduledTrigger` sweep runs every five minutes in the
background. The sweep is idempotent and can only advance ownership,
never acknowledge. Honest caveat: live firing of the scheduled sweep
is unverified until first deploy — manifest syntax is verified
against official Atlassian docs, and the evaluate-on-read path is
covered by tests either way.

## How do I install and test it?

[Installation link and steps are added after deploy — see
`docs/JUDGE-TESTING.md` for the 8-point verification script.] Demo
data seeds itself on first load, and the demo clock runs at 60x, so
LAB-1042 crosses its 15-minute escalation threshold about 9 real
seconds after seeding. "Reset demo data" on the project page reseeds.

## Which bonus tracks, and how?

- **Rovo / Assignable Agents** — the Dáhùn agent answers "Which
  critical results are still open, and who owns the next escalation?"
  from two read-only actions, with formatted report text.
- **Atlassian MCP** — the same three read-only actions are exposed as MCP tools
  (`list-open-loops`, `get-loop-status`), so external MCP clients get
  the same read-only reporting. External MCP exposure needs site-admin
  enablement; that step is part of the deploy checklist.

## What is demo, and what is live?

Real and tested now: the deterministic core (state machine, read-back,
escalation, breach/median maths), thresholds, SOP links, audit export,
agent report/refusal formatting, storage/resolver integration — 62
passing tests over the exact code the Forge functions call. Design
mocks (labelled as such) show the intended UI. Not yet live: Forge
lint/deploy/install on a real site, Rovo activation, MCP exposure,
and real Jira screenshots. The manifest's `app.id` is a placeholder
until registration. Nothing in the submission claims otherwise.

## Who built this, and why this problem?

Daniel Okeke, a Laboratory Science student at Obafemi Awolowo
University, Nigeria. Read-back of critical values is one of the first
safety rituals lab training teaches; Dáhùn (Yoruba: "answer/respond")
is that ritual given a clock, an owner, and an escalation path inside
the tool teams already use. The Nigerian small-lab context — phone
calls, paper logs, thin staffing at night — is exactly where an
unanswered result can sit unseen longest.

## What's next after the hackathon?

Jira-native routing (assignee/watchers, comments, escalation
subtasks — needs `write:jira-work`), an admin UI for per-project
policies, per-loop storage keys, real time instead of the demo clock,
and Marketplace publication only after hardening and a clinical-
workflow review with laboratory professionals. Dáhùn is a hackathon
build with fictional data; it is not cleared for clinical use.
