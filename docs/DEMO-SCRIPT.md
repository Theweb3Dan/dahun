# Demo script — Dáhùn (under 5 minutes, YouTube)

Target runtime **4:30**. Record after live deploy verification; every
on-screen claim below must be true on the deployed build before
recording. Demo data is fictional and the script says so. Demo clock:
60x (1 real second = 1 simulated minute). Reset demo data immediately
before recording so LAB-1042 starts at 6 minutes waiting and escalates
~9 real seconds after the panel opens — time the escalation beat to
that, or reset again and wait.


> **Teaser (12 Dec):** `assets/demo-teaser-1920x1080.mp4` and
> `assets/demo-teaser-1080x1920.mp4` (~10s) rendered in Daniel's chosen
> reference format — particle/halftone centre-locked zoom-out (tube →
> network globe → radial warp → lit Dáhùn icon → minimal end lockup),
> Kokoro am_michael VO. It is a teaser only; the submission demo below is
> still a live Jira capture after deploy.

Thumbnail: `assets/devpost-thumbnail-1200x800.png` (periwinkle base +
royal-blue accent; regenerate from `assets/brand-tokens.json` if the
palette changes).

## 0:00–0:25 — Hook: the name

**On screen:** Title card (thumbnail lockup), then cut to Jira issue
LAB-1042 with the Dáhùn panel closed.

**Narration:**
> "Dáhùn means 'answer' in Yoruba. In a laboratory, a critical result
> isn't safe until somebody answers for it. This is Dáhùn — critical
> results, answered — a Forge app for Jira."

## 0:25–1:10 — The clock

**On screen:** Open the Dáhùn issue panel on LAB-1042. Point at:
Potassium 6.8 mmol/L, sample SMP-8841, Waiting lozenge, minutes
waiting ticking, responsible role, next escalation + countdown, SOP
link.

**Narration:**
> "A critical potassium result has been raised. The acknowledgement
> clock is already running. The responsible role is named, the backup
> is named, and the lab SOP is one click away in Confluence. Sample IDs
> only — no patient names anywhere in this system."

## 1:10–1:50 — Wrong read-back stays open

**On screen:** Type `5.8` into the read-back field, submit. Warning
message appears; loop stays open; timeline gains `readback-mismatch`.

**Narration:**
> "To acknowledge, a human must read back the value. Watch what happens
> with the wrong value: refused, recorded, and the loop stays open.
> There is no click-to-dismiss, and no AI decides the match — it's
> deterministic code."

## 1:50–2:40 — Escalation on the demo clock

**On screen:** Stay on the panel. Waiting crosses 10 min (Near breach
lozenge), then 15 min: BREACH + Escalated L1 lozenges, "Currently
with: Duty consultant", timeline gains `escalated`.

**Narration:**
> "Nobody answered. The demo clock runs sixty times fast, so you can
> watch fifteen minutes pass: near-breach warning, then breach, and the
> loop escalates itself to the duty consultant. A scheduled sweep does
> this every five minutes even when nobody has the panel open."

*(Only keep the scheduled-sweep sentence if live verification confirms
the trigger fires; otherwise say "escalation is evaluated on every
read" — see NOTES.md.)*

## 2:40–3:20 — Correct read-back closes the loop

**On screen:** Type `6.8`, submit. Success message, Answered lozenge.
Click **Close loop**. Timeline shows the full story.

**Narration:**
> "Now the clinician answers — reads back 6.8 — and only then does the
> loop close. Every step is in the timeline: raised, notified, the
> wrong read-back, the escalation, the answer."

## 3:20–4:00 — Dashboard + audit export

**On screen:** Dáhùn project page. Open loops longest-waiting first
(LAB-1043 sodium breached/escalated, LAB-1044 glucose waiting), breach
count, median acknowledgement 9 min. Click **Show audit export**,
scroll briefly.

**Narration:**
> "The project page is the open-loops board: longest waiting first,
> breaches flagged, median acknowledgement time, and a one-click audit
> export of who was asked, who answered, and when."

## 4:00–4:30 — Rovo + the safety rule + close

**On screen:** Rovo chat. Ask: "Which critical results are still open,
and who owns the next escalation?" Show the answer. Then ask it to
acknowledge LAB-1043; show the refusal.

**Narration:**
> "The Rovo agent reports open loops and escalation ownership — the
> same read-only actions are exposed as MCP tools. But ask it to
> acknowledge a result and it refuses, because it can't: there is no
> acknowledge action for an agent to call. The agent reports. The human
> answers. Dáhùn — critical results, answered."

**End card:** lockup + "Built on Atlassian Forge · Codegeist 2026 ·
Fictional demo data".

## Recording checklist

- [ ] Live build verified (MORNING-CHECKLIST step 4) before recording
- [ ] Reset fictional demo data immediately before take
- [ ] No real patient data, names, or site details on screen
- [ ] Public YouTube upload, under 5:00, link into Devpost entry
