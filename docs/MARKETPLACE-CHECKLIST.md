# Marketplace bonus ($1,500) — checklist & timeline

Researched 12 Dec 2026 from official Atlassian sources only. Nothing
has been published or submitted; every step below needs Daniel's
account and explicit go-ahead.

## What the bonus actually requires

Codegeist 2026: "Best Marketplace published app — $1,500 to 6 projects
that must be **published to the Marketplace or submitted for listing**.
Provide either the link to the listing or **link to the Marketplace
review ticket**" (https://codegeist2026.devpost.com/). Submitted-for-
listing counts — approval before 22 Dec is **not** required. That is
what makes this bonus reachable inside the deadline.

## Official publishing path (Forge)

Sources:
- List a Forge app: https://developer.atlassian.com/platform/marketplace/listing-forge-apps/
- Security workflow: https://developer.atlassian.com/platform/marketplace/app-approval-security-workflow/
- Publish Developer Space: https://developer.atlassian.com/platform/forge/developer-space/publish-developer-space/

Requirements in order:
1. Atlassian account + Developer Space; **billing account setup +
   billing consent**; accept the **Marketplace Partner Agreement**;
   publish the space (name + contact email become public).
2. App **deployed to production** (`forge deploy -e production`) and
   **sharing enabled** in the developer console. Vendor must match
   the Developer Space the app is assigned to.
3. Submit listing: Atlassian **aims** for a decision within one week;
   actual times vary with volume. Submission asks, per scope, why it
   is necessary, plus any remote hostnames/IPs and data sent (Dáhùn:
   none — no egress).
4. New-app security workflow: app security questionnaire (auth, data
   security, controls, secrets, vulnerability management — auto-
   evaluated; a fail blocks listing), **partner identity verification
   (KYC/KYB)** via a third-party vendor, vulnerability scanning
   (critical/certain-high findings must be fixed), and the mandatory
   Privacy & Security tab answers.
5. Pricing decision: **free** is the simple path. Paid apps add
   licensing (`app.licensing.enabled`), staging tests, and cannot be
   installed from production until the listing is approved.

## Already have ✅

- Icon set (24–512px), Devpost thumbnail, concept poster, gallery
  images, pitch one-pager, teaser videos.
- Listing copy draft (`docs/LISTING-COPY.md`), privacy/security doc
  (`docs/PRIVACY-SECURITY.md`), judge FAQ, landing page (local).
- 62 passing tests; fictional demo data only; no patient names by
  design; no external egress; agent cannot acknowledge.
- Scope justifications drafted (update for `write:jira-work` +
  `search:confluence` — done in privacy/listing docs, phase 6).

## Missing / needs Daniel or live deploy ❌

- Atlassian account, Developer Space, billing consent, Partner
  Agreement acceptance, public vendor name/email decision.
- Production deploy + sharing enabled (needs the account gate).
- **Real Jira screenshots** to replace design mocks in the listing.
- Support contact/URL and a **hosted privacy-policy URL**.
- Security questionnaire answers in Daniel's name; KYC/KYB identity
  verification (his documents, his step — never shared with Teddy).
- Vulnerability-scan remediation if findings appear.
- Free-vs-paid decision (recommendation: free for Codegeist).

## Timeline to Tue 22 Dec 2026, 21:00 WAT

- **12–13 Dec:** account gate, core deploy + live verification,
  screenshots. Marketplace work does not start before the app runs.
- **14–16 Dec:** Developer Space + billing consent + agreement,
  production deploy, sharing on, listing submitted → **capture the
  review-ticket link** for the Devpost entry. Answer questionnaire;
  start KYC/KYB (longest unknown).
- **17–21 Dec:** respond to review findings if any; final demo video;
  Devpost submission completed with review-ticket link.
- **22 Dec:** buffer only. No first-time submissions on deadline day.

## Recommendation: CONDITIONAL GO (submitted-for-listing)

Go if core deploy succeeds by ~14 Dec and Daniel accepts the public
vendor profile + KYC/KYB + billing consent. The review-ticket route
means Atlassian's review speed cannot sink the bonus. No-go if it
starts eating the core submission (demo video, install link, Devpost
form) — the main category outranks a $1,500 bonus lane, and only one
bonus prize can be won per submission anyway.
