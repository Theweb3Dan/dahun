# Dáhùn — Critical results, answered

**Critical lab result acknowledgement for Jira** (Atlassian Forge app,
built for Codegeist 2026, Specialized Industries — healthcare).

- **Landing:** https://dahun-tau.vercel.app
- **Repo:** https://github.com/Theweb3Dan/dahun

Dáhùn means "answer" or "respond" in Yoruba. In the lab, a critical
result isn't safe until somebody answers for it. Dáhùn makes sure every
critical result tracked in Jira gets answered: an acknowledgement clock
starts when the result is raised, the responsible clinician role is
routed the result, a human must **read back the value** to acknowledge
(deterministic match — a wrong read-back leaves the loop open), and if
nobody answers within the threshold the loop **escalates** to the backup
role, then the duty manager. A project-page dashboard shows open loops
sorted by minutes waiting, breaches, and median acknowledgement time.

A Rovo agent (also exposed as MCP tools) can **report** open loops and
escalation ownership — and can **never acknowledge on a human's behalf**.
That is enforced in the core logic and by the absence of any
acknowledge action, not just by prompt wording.

## Safety boundaries

- **Fictional sample IDs only** in demo data (e.g. `SMP-8841`). No
  patient names anywhere in the system.
- **Not a LIMS replacement. Not an EHR replacement.** Dáhùn is an
  operational acknowledgement/escalation layer for teams already
  tracking work in Jira.
- **No diagnosis, no clinical decision-making.** It tracks whether a
  human answered, never what they should do clinically.
- **No external SMS/paging.** Routing and escalation happen inside Jira.
- Read-back matching is deterministic code. No LLM decides a match.
- Agents/MCP clients are read-only by construction (GET actions only).

## What's here

| Path | What |
| --- | --- |
| `src/core/loops.js` | Pure deterministic loop logic (state machine, escalation, breach/median maths, demo clock). No Forge imports, all time injected. |
| `src/core/seed.js` | Fictional demo loops (LAB-1042 potassium 6.8 mmol/L, LAB-1043 sodium, LAB-1044 glucose, one closed loop). |
| `src/store.js` | Forge KVS adapter + 60x demo clock + evaluate-on-read escalation. |
| `src/resolvers/index.js` | UI Kit resolvers (panel, acknowledge, close, dashboard, reset). |
| `src/actions.js` | Read-only Rovo agent / MCP action handlers (formatted report text included). |
| `src/core/agent.js` | Pure agent report formatting + deterministic acknowledgement refusal. |
| `src/scheduled.js` | fiveMinute scheduled escalation sweep (idempotent; live firing unverified until deploy). |
| `assets/` | Icon, Devpost thumbnail (1200×800), social/OG variant (1200×630), 9:16 concept poster (1080×1920, approved by Daniel), glass UI design mocks (dashboard 1600×1000, issue panel 1200×900, Rovo chat 1200×900), Devpost gallery set (`gallery-1..4`, consistent 1600×1000) and pitch one-pager (1600×2000). **Mocks are design mocks, not live screenshots** — fictional data, labelled as such. Design split (Daniel, 12 Dec): reference 2 = UI/UX (soft periwinkle, airy glass cards), reference 1 = typography only (huge tight ink grotesque, brace eyebrows, stats, numbered cards, pill CTA). Glassmorphism (frosted translucent panels, backdrop blur, translucent borders) is mock/landing presentation — the live Jira UI Kit panel uses native Forge components, which cannot do backdrop-blur. Tokens in `assets/brand-tokens.json`; `python3 scripts/make-assets.py` regenerates everything. |
| `site/index.html` | Static landing page (inline CSS, real `backdrop-filter` glass, images referenced relatively from `../assets/` so it opens locally). Install CTA is a placeholder until deploy. |
| `icons/issue-panel.svg` | Bundled panel icon referenced by manifest (`resource:icons;issue-panel.svg`). |
| `src/frontend/index.jsx` | UI Kit issue panel + project page (one resource, context-switched). |
| `manifest.yml` | Forge manifest: issue panel, project page, Rovo agent, MCP, actions, scopes. **`app.id` is a placeholder** until registration. |
| `test/` | 62 tests (`node --test test/*.test.js`): core + thresholds/SOP/audit + Rovo agent report/refusal + guarded notifications/Confluence SOP search (mocked clients) + integration tests with mocked Forge KVS/resolver (`test/integration.test.js`, stubs in `test/helpers/`). |
| `NOTES.md` | Forge doc sources + everything unverified without a live site. |
| `docs/SUBMISSION-DRAFT.md` | Devpost submission draft (honest, no fabricated metrics). |
| `docs/MORNING-CHECKLIST.md` | Exact account/deploy steps for Daniel. |
| `docs/DEMO-SCRIPT.md` | Timed under-5-minute YouTube demo script. Teaser rendered 12 Dec in Daniel's chosen reference format (first style): particle/halftone centre-locked zoom-out, tube → network globe → radial warp → lit icon, minimal end lockup; `assets/demo-teaser-1920x1080.mp4` + centre-safe `assets/demo-teaser-1080x1920.mp4` (~10s, Kokoro am_michael VO: “A critical result is only safe when a human answers. Dáhùn makes sure somebody does.”). Generator: `scripts/make-teaser.py`. Final demo remains a live Jira capture after deploy. |
| `docs/JUDGE-TESTING.md` | Judge install + 8-point verification. |
| `docs/PITCH-ONEPAGER.md` | Pitch one-pager (visual: `assets/pitch-onepager.png`, 1600×2000). |
| `docs/LISTING-COPY.md` | Marketplace/Devpost listing copy, privacy & security notes, screenshot captions. Honest placeholders until deploy. |
| `docs/PRIVACY-SECURITY.md` | Data stored, scope justification, no-egress, agent/MCP read-only safety, deletion/reset, honest limits. |
| `docs/JUDGE-FAQ.md` | Anticipated judge questions with honest short answers. |
| `docs/LAUNCH-POSTS.md` | Launch post drafts + 30-second spoken pitch. **Drafts only — do not post until live deploy + proof image.** |

## Test

```bash
npm test        # node --test — 62 tests, no Forge account needed
```

## Install / deploy (placeholders until account gate is cleared)

Requires an Atlassian account, a dev or demo site, and Forge CLI login.
Full ordered steps: `docs/MORNING-CHECKLIST.md`. Summary:

```bash
npm install -g @forge/cli@latest   # done on build VM: 16.1.0
forge login                        # Daniel: email + API token (never paste token in chat)
forge register                     # in this directory; writes the real app.id
forge lint
forge deploy
forge site provision               # demo site (or use a dev site)
forge install --demo-site          # or: forge install --site <site>.atlassian.net
```

Per-loop thresholds (warn/escalate/escalate-again/breach minutes) and
Confluence SOP links are part of the loop model; the dashboard offers a
plain-text/JSON audit export. A `fiveMinute` scheduledTrigger sweeps
escalations in the background (manifest syntax verified against
official docs; live firing unverified until deploy).

Demo data seeds itself on first panel/dashboard load. The demo clock
runs at 60x (1 real second = 1 simulated minute), so LAB-1042 crosses
its 15-minute escalation threshold about 9 real seconds after seeding.
"Reset demo data" on the project page reseeds.
