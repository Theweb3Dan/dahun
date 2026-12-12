# Privacy & security — Dáhùn

**Dáhùn — Critical results, answered.** Critical lab result
acknowledgement for Jira (Atlassian Forge), built for Codegeist 2026,
Specialized Industries (healthcare).

This document states plainly what Dáhùn stores, what permissions it
asks for and why, and where its safety boundaries are. It describes the
hackathon build in this repository. Dáhùn is **not cleared for clinical
use** and has not been deployed to any hospital.

## What data is stored

Loop state is stored in Atlassian Forge key-value storage (KVS) under
the app's own storage, in two keys:

| Key | Contents |
| --- | --- |
| `dahun:loops` | Array of acknowledgement loop records (below). |
| `dahun:demo-clock` | Demo-clock state: start times and the 60x speed factor, so a 15-minute escalation can be demonstrated in seconds. |

Each loop record holds only operational acknowledgement data:

- Loop ID and Jira issue key (e.g. `LAB-1042`)
- **Fictional sample ID** (e.g. `SMP-8841`) — by design there is no
  field for a patient name, date of birth, or any patient identifier,
  and demo data uses fictional sample IDs only
- Analyte, reported value and unit (e.g. potassium, `6.8`, `mmol/L`),
  and severity label
- Responsible role, backup role, duty-manager role, and the role that
  currently owns the loop (roles, not personal data about patients)
- Status (`open → notified → acknowledged → closed`), escalation level
- Timestamps: raised, notified, escalated, acknowledged, closed
- Who acknowledged (the signed-in Jira user's account identifier as
  supplied by Forge context) — accountability for the answer is the
  point of the system
- Per-loop thresholds (warn / escalate / escalate-again / breach, in
  minutes)
- Optional Confluence SOP URL (https, format-validated; stored and
  displayed as a link, **never fetched** by the app)
- Read-back attempts: the value a human typed, whether it matched, and
  when — so a wrong read-back is auditable, not hidden
- Timeline events reconstructing the loop's history

The audit export (dashboard button) serialises exactly this record to
text/JSON for the person clicking it. Nothing is sent anywhere else.

## Permissions (scopes) and why

The manifest requests exactly two scopes:

| Scope | Why |
| --- | --- |
| `storage:app` | Forge KVS persistence for loop state and the demo clock (the two keys above). |
| `read:jira-work` | Read Jira issue context so the issue panel knows which issue it is rendering on. Read-only. |
| `write:jira-work` | Clinician notifications only: issue comment mentioning the responsible clinician + add watcher on escalation/acknowledgement. **Feature is OFF in code (`src/config.js`) until live-verified**; while off, no Jira write is attempted. Role→account-ID mapping is explicit config; no users are invented. |
| `search:confluence` | Read-only CQL search for the analyte's SOP page (titles + URLs only, never page bodies, never creates/edits content). |

That is all. In particular:

- **No egress.** No outbound calls to external hosts and no
  external-fetch permission. The only API calls are Atlassian product
  APIs via Forge (Jira comments/watchers when notifications are
  enabled; Confluence SOP search). SOP page bodies are never fetched.
- **Jira writes are notification-only and OFF by default.** The sole
  writes in the codebase are an issue comment mentioning the
  responsible clinician and adding them as a watcher, gated by
  `NOTIFICATIONS_ENABLED` in `src/config.js` (false until
  live-verified) and an explicit role→account-ID map. Dáhùn never
  transitions issues, edits fields, or acknowledges for a human.
- **No external SMS, email, or paging.** Routing and escalation happen
  inside Jira.

## Agent and MCP safety

- The Rovo agent and the MCP tools expose the same three actions,
  `list-open-loops`, `get-loop-status` and `find-sop` (Confluence SOP
  search). All are **GET (read-only)**.
- **There is no acknowledge or close action** for an agent or MCP
  client to call. The capability does not exist, rather than existing
  and being discouraged by prompt wording.
- The core logic additionally refuses any non-human actor attempting
  to acknowledge or close a loop, and the resolver always takes the
  acknowledging actor from the signed-in human's Forge context.
- Read-back matching is deterministic code (numeric comparison:
  `6.8`, `6.80` and `6.8 mmol/L` match a reported `6.8`; `6.9` never
  does). No LLM decides whether a value matches.
- The agent is instructed to prefer the actions' formatted report
  text, never invent loops/values/owners/times, and to refuse
  acknowledgement requests with: *"The agent reports. The human
  answers."*

## Escalation behaviour

Escalation is evaluated two ways, sharing one code path so they can
never disagree:

1. **Evaluate-on-read** — every panel/dashboard/agent read first
   applies any escalations that are due.
2. **Scheduled sweep** — a Forge `scheduledTrigger` (`fiveMinute`
   interval) evaluates escalations in the background, so loops advance
   even when nobody has the panel open. The sweep is idempotent and
   can only change who owns the next answer; it can never acknowledge.

Live firing of the scheduled sweep is unverified until first deploy
(see `NOTES.md`). In the demo, time runs on a 60x demo clock; a
production build would replace it with real time.

## Deletion and reset

- **Reset demo data** (project page) overwrites both KVS keys with a
  fresh fictional seed and a fresh demo clock. Previous loop records
  are replaced, not archived by the app.
- Uninstalling the app removes its Forge storage with the app, per
  Atlassian's platform behaviour.
- There is no other copy: no external database, no analytics, no
  telemetry sent by Dáhùn itself.

## Honest limits

- **Not a medical device.** Dáhùn does not diagnose, interpret
  results, or recommend clinical action. It tracks whether a human
  answered — never what they should do clinically.
- **Not a LIMS or EHR replacement.** It is an operational
  acknowledgement/escalation layer for teams already tracking work in
  Jira. Results originate elsewhere; Dáhùn owns the answering loop.
- **Human acknowledgement is required by design.** If no human reads
  back the value, the loop stays open and keeps escalating. That is
  the safety property, and also the limit: Dáhùn cannot make a human
  answer, only make the unanswered state visible, timed, and owned.
- **Hackathon build.** Fictional data, demo clock, single-array KVS
  storage at demo scale, manifest not yet lint-validated (lint needs
  the developer's login). Marketplace publication would require
  hardening and a real clinical-workflow review with laboratory
  professionals first.
