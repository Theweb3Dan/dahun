# Devpost submission draft — Dáhùn

Listing title: **Dáhùn — Critical Result Acknowledgement for Jira**
Tagline: **Dáhùn — Critical results, answered**
Category: Apps for Specialized Industries (healthcare)
Bonus tracks: Rovo / Assignable Agents; Atlassian MCP

> Honesty rules for this draft: no invented metrics, no claimed users,
> no claimed hospital deployment. Demo data is fictional and says so.
> Bracketed items are filled in only after the live deploy/demo exists.

## Inspiration

I'm a Laboratory Science student. One of the first safety rituals you
learn about critical ("panic") values is read-back: the result is
phoned through, and the person receiving it repeats the value back so
both sides know it landed correctly. The dangerous moment isn't the
analyser flagging the value — it's the gap afterwards, when a critical
result is sitting somewhere waiting for a human to answer for it, and
nobody can see how long it has been waiting or whose turn it is next.

Dáhùn means "answer" or "respond" in Yoruba. In the lab, a critical
result isn't safe until somebody answers for it. So I built the
answering layer inside Jira, where hospital operations and lab teams
already track work: a clock, a named responsible role, a read-back, and
an escalation path that doesn't depend on someone remembering to chase.

## What it does

- A critical result on a Jira issue opens an **acknowledgement loop**
  in the Dáhùn issue panel: analyte, value, fictional sample ID,
  responsible role, backup role, minutes waiting, escalation threshold.
- To acknowledge, a human clinician must **read back the result value**.
  The match is deterministic code — a wrong read-back is recorded and
  the loop stays open. There is no "click to dismiss."
- If nobody acknowledges within the threshold (15 minutes in the demo
  policy), the loop **escalates to the backup role**, then to the duty
  manager at 30 minutes, with every step in a timeline. Thresholds
  (warn / escalate / escalate-again / breach) are configurable per
  loop — the seeded sodium loop runs a tighter policy than potassium —
  and each loop carries its Confluence SOP link in the panel.
- A five-minute **scheduled sweep** evaluates escalations in the
  background, so loops escalate even when nobody has the panel open
  (reads evaluate immediately too; both paths share one code path).
- The **project page** is an open-loops board: longest-waiting first,
  urgency and escalation lozenges, breach count, who owns each loop,
  who owns the next escalation and in how many minutes, median
  acknowledgement time, and a one-click **audit export** (text/JSON:
  thresholds, SOP links, timeline, read-back attempts).
- A **Rovo agent** answers "Which critical results are still open, and
  who owns the next escalation?" — and the same read-only actions are
  exposed as **MCP tools** (`list-open-loops`, `get-loop-status`).
- **The agent can never acknowledge.** There is no acknowledge action
  for it to call, and the core logic refuses non-human actors. In a
  safety workflow, the AI reports; the human answers.

Safety boundaries, stated plainly: fictional sample IDs only, no
patient names, not a LIMS or EHR replacement, no diagnosis or clinical
decision-making, no external SMS. Dáhùn tracks whether a human
answered — never what they should do clinically. Privacy/security
model: `docs/PRIVACY-SECURITY.md`; anticipated judge questions:
`docs/JUDGE-FAQ.md`.

## How we built it

- **Forge UI Kit**: `jira:issuePanel` for the loop + read-back form,
  `jira:projectPage` for the open-loops dashboard, one frontend
  resource switched by product context.
- **Pure deterministic core**: the loop state machine
  (open → notified → acknowledged → closed), escalation thresholds,
  breach and median maths live in dependency-free JavaScript with all
  time injected, covered by 62 tests (`node --test`): core logic,
  thresholds/SOP/audit, agent report/refusal, and integration tests
  over storage and resolvers with mocked Forge APIs — including
  wrong-read-back-stays-open and agent-cannot-acknowledge.
- **Forge KVS** (`storage:app`) persists loops and a 60x demo clock, so
  a 15-minute escalation can be demonstrated in seconds. Escalation is
  evaluated on read and by a `fiveMinute` `scheduledTrigger` sweep.
- **Rovo agent + `rovo:mcp`**: two GET-only actions shared by the agent
  and MCP. Read-only by construction.
- Scopes: `storage:app`, `read:jira-work`, `write:jira-work`
  (clinician notifications — code flag OFF until live-verified),
  `search:confluence` (read-only SOP search).

[Installation link: added after deploy]
[Demo video: under 5 minutes, added after recording]

## Gallery (order + captions)

Design mocks with fictional data — replace with live screenshots after
deploy if time allows; captions stay honest either way.

1. `assets/gallery-1-poster.png` — "Dáhùn — Critical results, answered.
   The whole concept in one frame: clock, read-back, escalation, safety rule."
2. `assets/gallery-2-dashboard.png` — "Open-loops dashboard (design mock):
   longest-waiting first, breach state, owner and next escalation per loop,
   median acknowledgement time."
3. `assets/gallery-3-panel.png` — "Issue panel on LAB-1042 (design mock):
   18:00 clock in breach, responsible/backup roles, human read-back field,
   full timeline."
4. `assets/gallery-4-rovo.png` — "Rovo agent (design mock): reports open
   loops and owners — and refuses to acknowledge for a clinician. The
   agent reports. The human answers."
Thumbnail: `assets/devpost-thumbnail-1200x800.png`.

## Challenges we ran into

- Designing the safety invariant so it holds even if the UI or prompt
  is bypassed: acknowledgement refusal for agents lives in the core
  logic and in the absence of an agent action, not in instructions.
- Read-back matching that is strict but human: "6.8", "6.80" and
  "6.8 mmol/L" match a reported 6.8; "6.9" never does — deterministic
  numeric comparison, no LLM judgement.
- Demoing time-based escalation honestly: an accelerated demo clock
  with injected time everywhere, so the same code paths run in tests,
  demo and (with a real clock) production.
- [Live-deploy challenges: added after first deploy — do not invent.]

## Accomplishments we're proud of

- A complete acknowledgement loop — clock, routing, read-back,
  escalation, dashboard, agent reporting — with the human-answers
  invariant enforced at every layer.
- 62 passing tests over the exact logic the Forge resolvers call,
  including integration tests for storage, read-back and the agent
  surface.
- [Anything from live testing: added only once true.]

## What we learned

- Forge's module model maps cleanly onto operational safety workflows:
  issue panel for the moment of action, project page for oversight,
  Rovo/MCP for reporting.
- The most important design decision was a negative one: what the
  agent must never be able to do.

## What's next

- Jira-native routing: assignee/watchers, comments and escalation
  subtasks (needs `write:jira-work`).
- Admin UI for per-project policies (per-loop thresholds already exist
  in the core), per-loop KVS keys, and replacing the demo clock with
  real time for production.
- Marketplace publication after hardening and a real clinical-workflow
  review with lab professionals. Dáhùn is a hackathon build with
  fictional data — it is not cleared for clinical use.


## Links

- Landing: https://dahun-tau.vercel.app
- Repo: https://github.com/Theweb3Dan/dahun
