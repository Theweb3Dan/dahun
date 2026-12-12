# Dáhùn — build notes, Forge doc sources, unverified items

Overnight build start: 12 Dec 2026. Everything below that could not be
verified without a live Atlassian site is marked **UNVERIFIED**. Nothing
in this repo has been deployed, registered, or submitted.

## Forge documentation sources used (official, developer.atlassian.com)

Manifest modules:

- Jira issue panel — https://developer.atlassian.com/platform/forge/manifest-reference/modules/jira-issue-panel/
- Jira project page — https://developer.atlassian.com/platform/forge/manifest-reference/modules/jira-project-page/
- Rovo agent — https://developer.atlassian.com/platform/forge/manifest-reference/modules/rovo-agent/
- Rovo action (manifest key is `action`, verbs GET/CREATE/UPDATE/DELETE/TRIGGER) — https://developer.atlassian.com/platform/forge/manifest-reference/modules/rovo-action/
- Rovo MCP (Preview; exposes `action` modules as MCP tools; max one per app; Rovo must be activated; external exposure admin-gated) — https://developer.atlassian.com/platform/forge/manifest-reference/modules/rovo-mcp/
- `app.rovo` metadata required for `rovo:mcp` apps from 5 Jan 2027 — https://developer.atlassian.com/changelog (entry dated 27 Nov 2026)
- Combined manifest example (issue panel + function + resources + scopes) — https://developer.atlassian.com/platform/forge/build-jira-comments-summarizer-with-openai/

Storage:

- KVS API (`kvs.get/set/delete`, `storage:app` scope required) — https://developer.atlassian.com/platform/forge/storage-reference/kvs/
- KVS API reference — https://developer.atlassian.com/platform/forge/storage-reference/kvs-api/

UI Kit / resolvers:

- `useProductContext` (may return undefined first; `moduleKey`, `extension.issue.key`, `extension.project.key`) — https://developer.atlassian.com/platform/forge/ui-kit/hooks/use-product-context/
- Form + useForm + Textfield + Button patterns — https://developer.atlassian.com/platform/forge/ui-kit/components/form/ and https://developer.atlassian.com/platform/forge/ui-kit/hooks/use-form/
- Textfield — https://developer.atlassian.com/platform/forge/ui-kit/components/textfield/
- Resolver (`@forge/resolver`, `resolver.define`, `getDefinitions`) and `invoke` from `@forge/bridge` — https://developer.atlassian.com/platform/forge/ui-kit/upgrade-to-ui-kit-latest/ and https://developer.atlassian.com/platform/tool/forge-quest/forge-novice/tutorial-pt2/

CLI / sites:

- Getting started (Node 22.23.4+ or 24.22.1+, `npm install -g @forge/cli`, `forge login` with email + API token) — https://developer.atlassian.com/platform/forge/getting-started/
- Demo development site (`forge site provision`, `forge install --demo-site`, 90 days, includes Jira + Rovo) — https://developer.atlassian.com/platform/forge/provision-a-demo-development-site/
- Hello-world Rovo agent — https://developer.atlassian.com/platform/forge/build-a-hello-world-rovo-agent/
- Hello-world Rovo MCP (CLI 13.3.0+) — https://developer.atlassian.com/platform/forge/build-a-hello-world-rovo-mcp/

## Verified locally overnight (12 Dec 2026)

- Node v24.22.1, npm 10.9.4 on this VM.
- Forge CLI installed cleanly with no account:
  `npm install -g @forge/cli@latest` → **16.1.0**.
- `forge register` exists in CLI 16.1.0 ("register an app you didn't
  create so you can run commands for it", `--personal` flag). This is
  the intended path to give this existing directory a real `app.id`
  after Daniel logs in. **UNVERIFIED** until run logged-in.
- `forge lint` **requires login** in CLI 16.1.0 ("Not logged in. Run
  forge login…"). Manifest therefore NOT lint-validated overnight.
- Dependencies installed and pinned: @forge/bridge ^7.5.0,
  @forge/kvs ^2.1.4, @forge/react ^12.6.1, @forge/resolver ^2.0.2,
  react ^18.3.1.
- Core logic unit tests: **27 tests, 27 pass, 0 fail** (`node --test`).

## UNVERIFIED — needs Daniel's account / live site

1. Manifest passes `forge lint` (blocked: lint needs login).
2. `app.rovo` block accepted by CLI 16.1.0 (enforcement starts
   5 Jan 2027; included early per changelog).
3. `forge register` flow for this directory and the real `app.id`
   format it writes into manifest.yml.
4. Handler paths `resolvers/index.handler`, `actions.listOpenLoops`,
   `actions.getLoopStatus` resolve as expected at deploy time.
5. One UI Kit resource serving both issue panel and project page via
   `context.moduleKey` (`dahun-issue-panel` / `dahun-project-page`).
   Fallback in code: presence of `extension.issue` vs
   `extension.project`.
6. Rovo action handler payload shape (code reads it defensively).
7. Accented characters in agent/MCP name "Dáhùn" and panel title pass
   validation and render correctly. Fallback if rejected: "Dahun" in
   manifest name fields only, descriptor lockup unchanged in UI copy.
8. Rovo activated on the dev/demo site; agent visible in Rovo.
9. MCP external exposure (admin must enable in Atlassian
   Administration → Connected apps) — needed only if judges/external
   clients must reach the tools; internal Rovo use may not need it.
10. KVS live behaviour, value size limits at demo scale, and whether
    storing all loops under one key (`dahun:loops`) is acceptable
    beyond demo scale. Fine for hackathon demo; per-loop keys are the
    production shape.
11. Issue panel icon is now Dáhùn's own bundled SVG
    (`icon: resource:icons;issue-panel.svg`, `icons/` resource) per
    official Icons docs — rendering UNVERIFIED until deploy.
    Working palette applied 12 Dec (Teddy's pick from Daniel's two
    references: periwinkle minimal base + royal-blue accent; tokens in
    `assets/brand-tokens.json`, regenerate via
    `python3 scripts/make-assets.py`).
12. Judge installation link flow (Forge distribution link vs
    Marketplace) — confirm against Codegeist submission instructions
    once Daniel has joined on Devpost.
13. Escalation is evaluate-on-read PLUS a `fiveMinute`
    `scheduledTrigger` sweep (`src/scheduled.js`, syntax verified
    against official module docs). Live firing, duplicate-invocation
    behaviour and the 204 response shape are UNVERIFIED until deploy;
    demo copy must not claim background escalation until confirmed.
14. No Jira issue mutation yet (no comments/transitions/subtasks);
    scopes are deliberately minimal (`storage:app`, `read:jira-work`).
    Adding writes later needs `write:jira-work` and re-consent.

## Phase 2 (12 Dec 2026, still pre-account)

Added: brand assets from colour tokens, UI polish, per-loop
thresholds, Confluence SOP links, audit export, scheduled sweep,
demo script, judge guide. Tests: **37 pass, 0 fail**.

Additional official doc sources used:

- Icons (bundled resource syntax `icon: resource:<key>;<path>`, or
  absolute self-hosted URL) — https://developer.atlassian.com/platform/forge/custom-ui/ and issue-panel module page https://developer.atlassian.com/platform/forge/manifest-reference/modules/jira-issue-panel/
- UI Kit components index (Lozenge, Badge, SectionMessage, Stack,
  Inline, Link, Spinner all listed) — https://developer.atlassian.com/platform/forge/ui-kit/components/
- Lozenge appearances (`warning|success|discovery|danger|neutral|information`) — https://developer.atlassian.com/platform/forge/ui-kit/components/lozenge/
- Link props (`href`, `children`, `openNewTab`) — https://developer.atlassian.com/platform/forge/ui-kit/components/link/
- Badge props (numeric `children`, `max`) — https://developer.atlassian.com/platform/forge/ui-kit/components/badge/
- Scheduled trigger module (`scheduledTrigger`, interval
  `fiveMinute|hour|day|week`, starts ~5 min after deployment, max 5,
  duplicates possible) — https://developer.atlassian.com/platform/forge/manifest-reference/modules/scheduled-trigger
- Scheduled trigger function response (204 = success) — https://developer.atlassian.com/platform/forge/function-reference/scheduled-trigger/

Phase-2 UNVERIFIED additions:

15. Bundled icon resource renders in the issue view; SVG accepted.
16. Scheduled sweep fires on the installed site and `forge logs`
    shows clean runs (checklist step 4.8).
17. SectionMessage `warning`/`error` appearances and Stack/Inline
    `space` token values render as expected in @forge/react 12.x.
18. Brand palette: mist periwinkle #DCE6F7, deeper periwinkle
    #B9CBEF, ink #101828, royal blue #245BFF, white #FFFFFF, critical
    red #E63946, warning amber #F59E0B, success green #0E7C66.
    Frontend urgency colours are semantic-appearance mappings at the
    top of `src/frontend/index.jsx` (`URGENCY_APPEARANCE`,
    `ESCALATION_APPEARANCE`) — UI Kit allows no hex colours.

## Phase 6 (12 Dec 2026, still pre-account)

Added: guarded clinician notifications (`src/notify.js`, flag OFF in
`src/config.js`, wired into scheduled sweep + acknowledgement
resolver), Confluence SOP search (`src/confluence.js` + read-only
`find-sop` Rovo/MCP action), `@forge/api` 8.6.0 adapter
(`src/forge-clients.js`, the only @forge/api caller), Teamwork Graph
and Marketplace research docs, click-by-click morning runbook.
Tests: **62 pass, 0 fail** (9 new in `test/phase6.test.js`, mocked
Jira/Confluence clients; integration action-list assertion updated
for find-sop, no-acknowledge invariant intact).

Official doc sources used (phase 6):

- Forge Jira automation tutorial (`write:jira-work` for Add comment;
  `api.asApp().requestJira` + `route`) —
  https://developer.atlassian.com/platform/forge/automate-jira-using-triggers/
- Jira issue comments REST v3 (POST /rest/api/3/issue/{id}/comment,
  ADF body, classic scope write:jira-work) —
  https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issue-comments/
- Jira issue watchers REST v2 (POST /rest/api/2/issue/{id}/watchers,
  bare JSON-string account ID body, write:jira-work; needs "Allow
  users to watch issues" ON + Manage watcher list permission) —
  https://developer.atlassian.com/cloud/jira/platform/rest/v2/api-group-issue-watchers/
- ADF structure (mention inline node) —
  https://developer.atlassian.com/cloud/jira/platform/apis/document/structure/
- Confluence CQL searching —
  https://developer.atlassian.com/cloud/confluence/advanced-searching-using-cql/
- Scope equivalences (`search:confluence` = "Search Confluence") —
  https://developer.atlassian.com/platform/adopting-forge-from-connect/connect-to-oauth2-scope-equivalences/
- requestConfluence / route encoding —
  https://developer.atlassian.com/platform/forge/apis-reference/fetch-api-product.requestconfluence/
- Teamwork Graph changelog (Preview, granular read:graph scopes) —
  https://developer.atlassian.com/platform/teamwork-graph/changelog/
- requestTeamworkGraph + tutorial (silent-empty on missing scopes) —
  https://developer.atlassian.com/platform/forge/apis-reference/ui-api-bridge/requestTeamworkGraph/
  and https://developer.atlassian.com/platform/forge/call-the-teamwork-graph-api/
- Marketplace listing / security workflow / Developer Space —
  https://developer.atlassian.com/platform/marketplace/listing-forge-apps/
  https://developer.atlassian.com/platform/marketplace/app-approval-security-workflow/
  https://developer.atlassian.com/platform/forge/developer-space/publish-developer-space/
- Codegeist bonuses (Teamwork Graph; Marketplace published OR
  submitted-for-listing with review-ticket link) —
  https://codegeist2026.devpost.com/

Phase-6 UNVERIFIED additions (live site required):

19. Mention in an app-authored comment actually notifies the
    clinician; watcher add succeeds under app-user permissions and
    site watcher config. Notifications stay OFF until Daniel maps
    real account IDs and watches one land.
20. Confluence search asApp returns SOP pages on the demo site
    (app-user view permissions, CQL relevance, _links shape).
    Honest empty state until an SOP page exists.
21. New scopes (`write:jira-work`, `search:confluence`) accepted at
    install; find-sop action payload shape (read defensively).
22. Teamwork Graph: NOT implemented — conditional go after core
    deploy (docs/TEAMWORK-GRAPH.md). Marketplace: NOT submitted —
    conditional go via submitted-for-listing review ticket
    (docs/MARKETPLACE-CHECKLIST.md). Neither is claimed in copy.
