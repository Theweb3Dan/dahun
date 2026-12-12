# Marketplace / listing copy — Dáhùn

Draft listing copy for the Atlassian Marketplace / Devpost entry.
Honest by construction: no install counts, reviews, ratings or
outcome metrics are claimed, because none exist yet. Placeholders in
[brackets] are filled only after live deploy.

## App name

**Dáhùn — Critical Result Acknowledgement for Jira**

## Tagline

Critical results, answered.

## Short description (≤ 250 chars)

> Critical lab result acknowledgement for Jira: a clock starts when a
> result is raised, a human must read back the value to answer, and
> unanswered results escalate automatically. The agent reports. The
> human answers.

## Long description

Dáhùn (Yoruba for "answer" or "respond") makes sure every critical
laboratory result tracked in Jira gets answered.

When a critical result is raised, Dáhùn starts an acknowledgement
clock on the issue, names the responsible clinician role and the
backup, and links the lab SOP in Confluence. To acknowledge, a human
must read back the exact result value — the match is deterministic
code, so a wrong read-back is refused, recorded, and the loop stays
open. If nobody answers within the threshold, the loop escalates
automatically to the backup role, then the duty manager, with
per-loop configurable thresholds and a background sweep every five
minutes.

The open-loops project page shows every unanswered result
longest-waiting first, flags breaches, reports the median
acknowledgement time, and exports a plain-text/JSON audit trail of
who was asked, who answered, and when.

A Rovo agent — with the same read-only actions exposed as MCP tools —
answers "Which critical results are still open, and who owns the next
escalation?" It can never acknowledge on a human's behalf: there is
no acknowledge action for an agent to call.

**The agent reports. The human answers.**

### What Dáhùn is not

- Not a LIMS replacement and not an EHR replacement.
- No diagnosis and no clinical decision-making.
- No external SMS or paging; routing happens inside Jira.
- Demo data uses fictional sample IDs only. No patient names.

## Categories / keywords

- Category: Specialized Industries · Healthcare · Laboratory
- Keywords: critical results, acknowledgement, read-back, escalation,
  laboratory, clinical safety, Rovo agent, MCP, audit trail

## Privacy & security notes

- **Data stored:** loop state (issue key, sample ID, analyte, value,
  owner roles, thresholds, SOP link, timeline, read-back attempts)
  and the demo clock, in Forge KVS under the `storage:app` scope.
- **Scopes requested:** `storage:app` (app storage),
  `read:jira-work` (issue context for the panel), `write:jira-work`
  (clinician notifications: mention comment + watcher — feature OFF
  in code until live-verified; no Jira write while the flag is off),
  and `search:confluence` (read-only SOP page search, titles/URLs
  only).
- **No patient names:** the data model carries sample IDs and roles,
  not patient identity. Demo seed data is entirely fictional.
- **No egress:** no external network calls. Atlassian product APIs
  only (Jira/Confluence via Forge); SOP links are displayed, and SOP
  search returns titles/URLs, never page bodies.
- **Agent safety:** Rovo/MCP actions are read-only (GET). There is no
  acknowledge or close action, and core logic refuses non-human
  actors — acknowledgement requires a signed-in human read-back in
  the issue panel.
- **Read-back matching** is deterministic code; no LLM decides a
  match.
- [Data residency / retention statement to confirm at Marketplace
  submission time against the deployed app's actual configuration.]

## Support

- Support: [support email / URL — placeholder until listing]
- Documentation: [landing page URL — placeholder until published]
- Built for Atlassian Codegeist 2026 by Daniel Okeke.

## Screenshot captions (design mocks until live capture)

1. **Concept poster** — "Dáhùn — Critical results, answered. The
   whole loop on one page." (`assets/gallery-1-poster.png`)
2. **Open-loops dashboard** — "Every unanswered critical result,
   longest-waiting first, breaches flagged."
   (`assets/gallery-2-dashboard.png`, design mock, fictional data)
3. **Issue panel** — "The acknowledgement clock, owner roles and
   human read-back on the Jira issue."
   (`assets/gallery-3-panel.png`, design mock, fictional data)
4. **Rovo agent** — "The agent reports open loops — and refuses to
   acknowledge for a clinician."
   (`assets/gallery-4-rovo.png`, design mock, fictional data)

Replace mocks with live Jira screenshots after deploy verification;
captions stay the same, "design mock" labels come off.
