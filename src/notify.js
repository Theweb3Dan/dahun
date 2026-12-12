// Guarded clinician notifications for Dáhùn.
//
// On escalation / acknowledgement, optionally post a Jira issue comment
// mentioning the responsible clinician and add them as a watcher, so the
// human who must answer actually hears about it in Jira.
//
// Safety posture (non-negotiable):
// - Default OFF. `enabled` must be explicitly true (src/config.js keeps
//   it false until live-verified on a real site).
// - Never invents users: notification only happens when the loop's
//   current owner role maps to a real account ID in config.
// - A notification can never acknowledge or close a loop. It only
//   points a human at the panel. The agent reports; the human answers.
// - Failures are captured and returned, never thrown into the loop
//   state machine: a failed comment must not break escalation maths.
//
// The Jira calls themselves are injected (`postComment`, `addWatcher`)
// so this module is unit-testable with mocks; src/forge-clients.js is
// the only place that talks to @forge/api.

/** ADF paragraph from inline nodes. */
function paragraph(content) {
  return { type: 'paragraph', content };
}

function text(value) {
  return { type: 'text', text: value };
}

function mention(accountId, displayName) {
  return {
    type: 'mention',
    attrs: { id: accountId, text: `@${displayName}` },
  };
}

/**
 * Build the ADF comment body for a notification event.
 * event: 'escalated' | 'acknowledged'
 */
export function buildNotificationAdf(loop, event, accountId) {
  const owner = loop.currentOwnerRole;
  const headline =
    event === 'escalated'
      ? `Dáhùn escalation (level ${loop.escalationLevel}): critical ${loop.analyte} result ${loop.value} ${loop.unit} on ${loop.issueKey} is still unacknowledged and now sits with ${owner}.`
      : `Dáhùn: critical ${loop.analyte} result ${loop.value} ${loop.unit} on ${loop.issueKey} has been acknowledged by a clinician with read-back.`;
  const action =
    event === 'escalated'
      ? 'Please open the Dáhùn panel on this issue and acknowledge with read-back. Only a human can close this loop.'
      : 'No further action needed; the acknowledgement is on the audit timeline.';
  const firstLine = accountId
    ? [mention(accountId, owner), text(` ${headline}`)]
    : [text(headline)];
  return {
    type: 'doc',
    version: 1,
    content: [paragraph(firstLine), paragraph([text(action)])],
  };
}

/**
 * Notify about a loop event, if (and only if) notifications are enabled
 * and the owner role maps to a real account ID.
 *
 * deps: { postComment(issueKey, adf), addWatcher(issueKey, accountId) }
 * config: { enabled, roleAccountIds }
 * Returns a result object; never throws.
 */
export async function notifyLoopEvent(loop, event, deps, config) {
  if (!config?.enabled) {
    return { sent: false, reason: 'notifications-disabled' };
  }
  const accountId = config.roleAccountIds?.[loop.currentOwnerRole] ?? null;
  if (!accountId) {
    return { sent: false, reason: 'no-account-mapping', role: loop.currentOwnerRole };
  }
  if (!loop.issueKey) {
    return { sent: false, reason: 'no-issue-key' };
  }
  const errors = [];
  let commented = false;
  let watching = false;
  try {
    await deps.postComment(loop.issueKey, buildNotificationAdf(loop, event, accountId));
    commented = true;
  } catch (err) {
    errors.push(`comment: ${err?.message ?? String(err)}`);
  }
  try {
    await deps.addWatcher(loop.issueKey, accountId);
    watching = true;
  } catch (err) {
    errors.push(`watcher: ${err?.message ?? String(err)}`);
  }
  return {
    sent: commented || watching,
    commented,
    watching,
    accountId,
    ...(errors.length ? { errors } : {}),
  };
}
