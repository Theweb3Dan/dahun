# Morning checklist — Daniel's steps (account gate)

Overnight state: code, tests (37/37 pass), manifest, brand assets
(working palette: periwinkle base + royal-blue accent, tokens in
`assets/brand-tokens.json`), demo script and judge guide all built in
`~/workspace/dahun/`. Forge CLI 16.1.0 already installed on the build
VM. **Nothing is registered, deployed or submitted.** Everything below
needs Daniel personally because it involves his accounts, credentials
or attestations. Deadline: **Tue 22 Dec 2026, 21:00 WAT**.

## Step 0 — first step (do this first)

Create/sign in to your **Atlassian account** and create a free
**developer site** (Atlassian cloud dev site), OR decide to use a Forge
**demo site** provisioned by CLI in Step 3. Demo site is faster (seeded
data, Jira + Rovo included, 90 days); a dev site is yours long-term.
Recommendation: demo site first to prove the deploy, dev site after if
judges need a stable install target.

## Step 1 — API token (Daniel only, never share it)

1. In your Atlassian account settings, create an **API token**
   (Security → API tokens). Follow Atlassian's current on-screen flow.
2. **Never paste the token into chat** — not to Teddy, not anywhere.
   You type it only into the `forge login` prompt on the machine.

## Step 2 — Forge CLI login + register the app

In `~/workspace/dahun/`:

```bash
forge login        # enter your Atlassian email + API token at the prompt
forge whoami       # confirm it shows your account
forge register     # registers THIS directory; writes the real app.id into manifest.yml
forge lint         # first manifest validation (lint needs login — unverified overnight)
```

- If `forge register` asks personal vs developer space: choose
  personal (`--personal` if prompted that way).
- If lint rejects the accented name "Dáhùn" or the `app.rovo` block,
  tell Teddy the exact error — fallbacks are ready (see NOTES.md).
- After register, check `manifest.yml` app.id no longer says
  REPLACE-WITH-REAL-APP-ID.

## Step 3 — Deploy + install

Demo-site route:

```bash
forge deploy
forge site provision        # skip if already provisioned
forge install --demo-site
```

Dev-site route instead:

```bash
forge deploy
forge install --site <your-site>.atlassian.net
```

Accept the scopes when prompted (`storage:app`, `read:jira-work`).
After any later code change: `forge deploy` then
`forge install --upgrade`.

## Step 4 — Live verification (with Teddy, ~15 min)

1. Create/open a Jira issue (ideally key LAB-1042 in a LAB project, so
   the seeded potassium loop attaches; panel falls back to LAB-1042
   demo loop otherwise).
2. Issue panel shows: Potassium 6.8 mmol/L, waiting clock ticking
   (60x demo clock), responsible/backup roles.
3. Wrong read-back (e.g. 5.8) → refused, loop stays open.
4. Correct read-back (6.8) → acknowledged. Then Close loop.
5. Reset demo from the project page; wait ~9 seconds; LAB-1042
   escalates to Duty consultant. LAB-1043 (sodium) should already be
   breached/escalated on first view.
6. Project page: open loops longest-waiting first, breach count,
   median acknowledgement 9 min.
7. Rovo: confirm Rovo is activated on the site; ask the Dáhùn agent
   "Which critical results are still open, and who owns the next
   escalation?" Then try to trick it into acknowledging — it must
   refuse and point to the panel.
8. Scheduled sweep: after ~5 minutes, check `forge logs` for the
   `evaluate-escalations` scheduledTrigger firing without errors, and
   confirm the bundled panel icon (`resource:icons;issue-panel.svg`)
   renders instead of a generic app icon.
9. MCP: check the tools are visible where expected; external exposure
   needs an admin to enable it in Atlassian Administration →
   Connected apps (only if judges/external clients need it).

## Step 5 — Devpost (Daniel personally)

1. Join **Codegeist 2026** on Devpost with your own account; accept
   rules/eligibility attestations yourself.
2. Create the project entry: title "Dáhùn — Critical Result
   Acknowledgement for Jira", category **Specialized Industries**,
   bonus tracks **Rovo/Assignable Agents** + **Atlassian MCP**.
3. Paste copy from `docs/SUBMISSION-DRAFT.md` (Teddy finalises after
   live verification — bracketed items get real values only).
4. Add the Forge **installation link** for judges (confirm exact
   sharing flow in the submission form) and the **public YouTube demo
   under 5 minutes** once recorded.
5. Submit before **Tue 22 Dec 2026, 21:00 WAT**. Do not leave the
   final submit click to the last hour.

## If Atlassian blocks (account/site/Rovo unavailable)

Stop and tell Teddy the exact error. Locked fallback concept is
PostProof (creator-campaign brief compliance) — only pivoted to on
Daniel's explicit say-so, not automatically.
