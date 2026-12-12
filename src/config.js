// Dáhùn runtime configuration.
//
// Clinician notifications (Jira comments with mentions + watchers) are
// OFF by default and stay off until Daniel has deployed to a real site,
// mapped roles to real account IDs below, and live-verified that a
// mention actually notifies the right clinician (see NOTES.md,
// "Phase 6"). Flipping this flag is a deliberate, post-verification act
// — never a demo shortcut. With the flag off, no Jira write is ever
// attempted, even though the manifest declares the write scope so the
// capability can be enabled without a re-consent round-trip.

export const NOTIFICATIONS_ENABLED = false;

// Role name (as used on loops, e.g. "Duty consultant") -> Jira account
// ID. Empty on purpose: Dáhùn never invents users. A loop whose current
// owner role has no mapping here is simply not notified.
export const ROLE_ACCOUNT_IDS = Object.freeze({});

// Optional Confluence space key to scope SOP searches (e.g. "LAB").
// Null = search all spaces the app user can view.
export const SOP_SPACE_KEY = null;
