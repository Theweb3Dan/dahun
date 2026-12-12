# Teamwork Graph bonus ($1,500) — feasibility & recommendation

Researched 12 Dec 2026 from official Atlassian/Codegeist sources only.
Nothing here is implemented; no manifest module or scope has been added.

## What qualifies

Codegeist 2026 bonus: "Best apps with Teamwork Graph integration —
$1,500 to 6 projects that connect data into the graph and/or consume
data from the TWG API" (https://codegeist2026.devpost.com/). One
submission can win at most one Grand Prize and one Bonus Prize, so
Teamwork Graph eligibility adds a lane; it does not stack cash on top
of a Rovo/MCP bonus win.

## What the API is (official docs)

- Teamwork Graph API is in **Preview** (changelog, 15 Oct 2026):
  relationship-first GraphQL querying across Jira work items,
  Confluence content, people, teams, goals and connected tools.
  https://developer.atlassian.com/platform/teamwork-graph/changelog/
- From Forge: frontend `requestTeamworkGraph` bridge, or backend
  `api.asUser().requestTeamworkGraph()` from `@forge/api`.
  https://developer.atlassian.com/platform/forge/apis-reference/ui-api-bridge/requestTeamworkGraph/
- Tutorial: curated typed queries first (e.g.
  `atlassianUserAssignedJiraWorkItems`, `confluencePageContributors`),
  persisted Cypher `customQuery` if needed; GraphiQL explorer on the
  site; Query Builder at https://teamwork-graph.atlassian.com/query-builder
  https://developer.atlassian.com/platform/forge/call-the-teamwork-graph-api/
- **Granular scopes per object type**, including intermediate traversal
  objects: e.g. `read:graph:issue:jira`, `read:graph:page:confluence`,
  `read:graph:user:atlassian`, `read:graph:team:atlassian`. An org
  admin must grant them on install/configure.
- **Silent-empty risk (documented):** missing/disabled scopes do not
  error — queries succeed but omit unreadable data, possibly returning
  empty results. On a fresh demo site with seeded data, graph coverage
  is unproven until spiked live.

## Fit for Dáhùn

Conceptually strong, demo-risky:

- **Connected context:** for an open loop, show the people/team around
  the Jira issue and the contributors/owners of the linked Confluence
  SOP page — "who else can answer this?" That is a real escalation
  aid, not decoration.
- **Routing hint:** SOP page contributors as candidate backup owners
  when the mapped role is unanswered.
- It does **not** change the safety core: graph data is read-only
  context; acknowledgement stays human-only in the panel.

## Recommendation: CONDITIONAL GO — after core deploy, never before

1. Core first: register/lint/deploy/install, panel + dashboard +
   Rovo/MCP live-verified, real screenshots, demo recorded. The main
   category (Specialized Industries) and Rovo/MCP lanes are worth
   more than this bonus and are already built.
2. Then, only if that lands with days to spare before 22 Dec 21:00
   WAT, spike the smallest qualifying slice (below) on the demo site
   with **freshly created** issue + SOP page (seeded data may not be
   in the graph). Time-box: half a day.
3. Ship it only if the spike returns real data on camera. An
   empty-state-only integration reads as vapour to judges and adds
   scopes that slow Marketplace/privacy review. If the spike is
   empty, cut cleanly — no manifest change, no copy claim.

## Exact implementation sketch (if go)

- Backend only: new `src/teamwork-graph.js` with injected
  `requestTeamworkGraph(query, variables)`; adapter in
  `src/forge-clients.js` via `api.asUser().requestTeamworkGraph()`
  (asUser, so results respect the viewer's permissions).
- One curated query first: Confluence page contributors for the
  loop's SOP page (fallback: assigned Jira work items for the owner).
  Persisted Cypher only if curated fields cannot express it.
- Manifest: add only the granular scopes the final query touches
  (likely `read:graph:page:confluence` + `read:graph:user:atlassian`),
  each justified in listing/privacy docs. No new module needed if
  surfaced through the existing resolver/Rovo action.
- Surface: "Connected context" section in the Rovo report + panel
  (names of SOP contributors / team), with an honest empty state
  ("No connected context returned by Teamwork Graph yet").
- Tests: mocked GraphQL responses — populated, empty, and error
  shapes; empty must render the honest state, never invented people.
- Demo: create the LAB issue and SOP page live on the demo site,
  allow graph indexing time, show the context appearing; keep the
  teaser + live-proof structure unchanged.

## Decision needed from Daniel

None now. The gate is empirical: core deploy first, spike second,
decision on evidence. Do not promise Teamwork Graph in submission
copy until the spike returns data.
