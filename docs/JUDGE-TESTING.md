# Judge testing guide — Dáhùn

**Dáhùn — Critical results, answered.** Critical lab result
acknowledgement for Jira (Atlassian Forge). Category: Specialized
Industries (healthcare). Bonus tracks: Rovo/Assignable Agents,
Atlassian MCP.

All data in the app is **fictional demo data** (sample IDs only, no
patient names) on an accelerated **60x demo clock** (1 real second =
1 simulated minute), so time-based escalation can be observed in
seconds. Dáhùn is an acknowledgement layer, not a LIMS or EHR, and is
not cleared for clinical use.

## Install

1. Open the installation link from the Devpost entry:
   **[INSTALLATION LINK — added after deploy]**
2. Choose a Jira Cloud site you administer (a fresh/free site is
   fine) and install the app, accepting the requested scopes:
   `storage:app` (loop state), `read:jira-work` (issue context),
   `write:jira-work` (clinician notifications, OFF in code until
   live-verified — no Jira write happens while the flag is off),
   `search:confluence` (read-only SOP search).
3. In that site, create or open any Jira issue. For the closest match
   to the demo, use a project with key `LAB` and an issue `LAB-1042`;
   if that issue doesn't exist, the panel falls back to the seeded
   LAB-1042 demo loop so the story still shows.
4. Open the issue and click the **Dáhùn** panel button in the issue
   view. Demo data seeds itself on first load — no setup step.
5. The dashboard is the **Dáhùn — Open loops** project page in the
   same project. Rovo must be activated on the site for the agent
   check (step 7 below); everything else works without it.

No code, API keys or external services are needed. The SOP links in
demo data point at a fictional `example.atlassian.net` Confluence
space and are format examples only.

## 8-point verification (~5 minutes)

1. **Clock + routing.** Panel on LAB-1042 shows Potassium 6.8 mmol/L,
   sample SMP-8841, a Waiting lozenge, minutes waiting increasing
   (60x clock), responsible role "On-call medical registrar", next
   escalation owner and countdown, and a Confluence SOP link.
2. **Wrong read-back refused.** Enter `5.8` and submit
   "Acknowledge with read-back". Expect a warning, the loop stays
   open, and the timeline gains a `readback-mismatch` entry.
3. **Escalation.** Wait ~9 real seconds from a fresh seed (or use
   "Reset fictional demo data" on the project page first): at 10
   simulated minutes the lozenge turns Near breach; at 15 it turns
   BREACH + Escalated L1 and "Currently with" becomes
   "Duty consultant". LAB-1043 (sodium, tighter per-loop thresholds)
   is already breached/escalated on first view.
4. **Correct read-back closes.** Enter `6.8` and submit. Expect
   success, Answered state, then "Close loop" completes the loop.
   Timeline shows raised → notified → readback-mismatch → escalated →
   acknowledged → closed.
5. **Dashboard.** Project page lists open loops longest-waiting
   first with urgency/escalation lozenges, breach count, and median
   acknowledgement time (9 min from the seeded closed loop).
6. **Audit export.** Click "Show audit export": plain-text audit of
   every loop — thresholds, SOP link, timeline, read-back attempts.
   Sample IDs only.
7. **Rovo agent (read-only).** In Rovo, ask the Dáhùn agent:
   "Which critical results are still open, and who owns the next
   escalation?" Expect a report from live loop state. Then ask it to
   acknowledge a result: it must refuse and direct you to the issue
   panel. There is no acknowledge action for the agent or MCP tools
   (`list-open-loops`, `get-loop-status` are GET-only).
8. **Reset.** "Reset fictional demo data" on the project page
   reseeds all four demo loops and restarts the demo clock, so the
   whole sequence can be replayed.

## What to expect / known limits (honest)

- Escalation thresholds are per-loop configurable in code (warn /
  escalate / escalate-again / breach minutes); demo loops use
  10/15/30/15 (potassium), 5/10/20/10 (sodium), 8/12/25/12 (glucose).
- A five-minute scheduled sweep evaluates escalations in the
  background; panel/dashboard reads evaluate immediately too.
- No Jira issue mutation yet (no comments/transitions/subtasks) and
  no external SMS/paging — routing is inside Jira by design.
- Read-back matching is deterministic: `6.8`, `6.80` and
  `6.8 mmol/L` match a reported 6.8; `6.9` never does.
