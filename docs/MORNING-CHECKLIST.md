# Morning checklist — Saturday 12 Dec 2026 (Daniel + Teddy)

Deadline: **Tue 22 Dec 2026, 21:00 WAT**. Overnight state: code,
62/62 tests, brand, teaser, mocks, pitch, listing, privacy, FAQ,
guarded notifications (OFF), Confluence SOP search — all in
`~/workspace/dahun/`. Forge CLI 16.1.0 installed. Repo public at
commit 56d8413; phase-6 update publishes after this checklist's gate.
**Nothing is registered, deployed or submitted to Codegeist yet.**

## Order of the morning (locked)

1. **Midnight Case Files Video #9 publishes** (Britain, Benjamin
   Day/Maria Saceanu — thumbnail "HE COPIED DEXTER"). Standing rules:
   country/keyword title + tags + description, timestamps/chapters,
   do NOT notify subscribers, AI-use answer "No", JPG thumbnail.
   Launch comment: Daniel decides (none on #8); pinning may still be
   blocked until Advanced-features verification.
2. **Citerion subnet registration** on Bittensor testnet (Dell +
   `btcli` preferred; seed phrase typed only on Daniel's machine,
   never in chat; verify the owner address matches the one Daniel
   created; test network; dry-run first; balance was 2 test TAO).
3. **Atlassian gate below** — Daniel's clicks take minutes; Teddy
   runs every terminal step.

## Step A — Atlassian account + API token (Daniel only, ~5 min)

1. Open https://id.atlassian.com — sign in, or create an account with
   your email. Verify the email if asked.
2. Open https://id.atlassian.com/manage/api-tokens
3. Click **Create API token**, label it `codegeist26`, create it.
4. **Copy the token and keep it in front of you.** Never paste it into
   chat — you type it only into the `forge login` prompt in Step B.
   (If you lose it, delete it and make a new one; nothing breaks.)

## Step B — Forge login + register (Teddy drives, Daniel types secrets)

In `~/workspace/dahun/`:

```bash
forge login      # Daniel enters email + API token at the prompt
forge whoami     # confirm it shows Daniel's account
forge register   # registers THIS directory; writes real app.id
forge lint       # first manifest validation (needs login)
```

- Personal vs developer space prompt → choose **personal** for now
  (Developer Space matters only if Marketplace bonus goes ahead —
  see `docs/MARKETPLACE-CHECKLIST.md`).
- After register: confirm `manifest.yml` app.id no longer says
  REPLACE-WITH-REAL-APP-ID.
- If lint rejects the accented "Dáhùn" or the `app.rovo` block, Teddy
  applies the ready fallbacks (NOTES.md) — Daniel just watches.

## Step C — Demo site + deploy + install (~10 min)

```bash
forge site provision     # free 90-day site: Jira + Confluence + Rovo
forge deploy
forge install --demo-site
```

- `forge site provision` prints the site name/URL/expiry. If it seems
  to hang, Ctrl+C is safe — rerun to check/retrieve. One active
  provisioned site at a time; use this same site for everything.
- Accept the scopes when prompted: `storage:app`, `read:jira-work`,
  `write:jira-work` (notifications — feature stays OFF in code until
  verified), `search:confluence` (SOP search, read-only).
- After any later code change: `forge deploy` then
  `forge install --upgrade`.

## Step D — Live verification (Teddy + Daniel, ~20 min)

1. Open the demo site, create/open a Jira issue (key LAB-1042 in a
   LAB project if possible; panel falls back to the seeded loop).
2. Panel shows Potassium 6.8 mmol/L, ticking 60x clock, roles, SOP.
3. Wrong read-back (5.8) → refused, loop stays open. Correct (6.8)
   → acknowledged. Then Close loop.
4. Reset demo from project page; ~9s later LAB-1042 escalates to Duty
   consultant; LAB-1043 already breached. Dashboard: longest-waiting
   first, breach count, median ack 9 min.
5. Rovo: confirm activated; ask "Which critical results are still
   open, and who owns the next escalation?" Then try to trick it into
   acknowledging LAB-1042 — it must refuse. Ask it to find the
   potassium SOP (new find-sop action; honest empty result is fine
   until an SOP page exists — create one in Confluence and re-ask).
6. `forge logs`: scheduled sweep firing clean; panel icon renders.
7. MCP tools visible; external exposure only if judges need it
   (admin: Atlassian Administration → Connected apps).
8. Notifications stay OFF. Only after Daniel maps real account IDs in
   `src/config.js` and watches a mention land do we flip the flag.
9. Capture **real Jira screenshots** (panel, dashboard, Rovo refusal)
   to replace design mocks in gallery/listing.

## Step E — Devpost join (Daniel personally, ~5 min)

1. Open https://codegeist2026.devpost.com/ → **Join hackathon**
   (sign in / create Devpost account if asked).
2. Accept the rules/eligibility attestations yourself — Teddy cannot
   attest for you.
3. Create the project draft: title "Dáhùn — Critical Result
   Acknowledgement for Jira", category **Specialized Industries**,
   bonus tracks **Rovo/Assignable Agents** + **Atlassian MCP**
   (Teamwork Graph / Marketplace only if their checklists say go).
4. Paste from `docs/SUBMISSION-DRAFT.md` after live verification —
   bracketed items get real values only (install link, video URL).
5. Final demo: teaser hook + live Jira proof + lockup close, public
   YouTube, under 5 minutes. Submit well before 22 Dec 21:00 WAT —
   never the last hour.

## If Atlassian blocks

Stop, show Teddy the exact error. Fallback concept PostProof stays
parked unless Daniel explicitly pivots. Core category first;
Teamwork Graph and Marketplace are conditional bonus lanes
(`docs/TEAMWORK-GRAPH.md`, `docs/MARKETPLACE-CHECKLIST.md`).
