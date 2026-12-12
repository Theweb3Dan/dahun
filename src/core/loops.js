// Dáhùn — Critical results, answered.
// Pure, deterministic core logic for critical lab result acknowledgement loops.
//
// Design rules (locked concept, do not drift):
// - Fictional sample IDs only. No patient names anywhere in this system.
// - Read-back matching is deterministic string/number comparison. No LLM
//   ever decides whether a value matches.
// - An agent (Rovo / MCP / any automation) can NEVER acknowledge or close
//   a loop. Only a human actor can. This is enforced here, in the core,
//   not just in prompts or UI.
// - All time is injected (milliseconds since epoch). Nothing in this file
//   reads the wall clock, so every behaviour is unit-testable and the demo
//   clock can accelerate time without touching the logic.
//
// Loop state machine:
//   open --notify--> notified --acknowledge(read-back match)--> acknowledged --close--> closed
//   open/notified --acknowledge(wrong read-back)--> unchanged (attempt recorded)
//   open/notified --evaluateEscalation(past threshold)--> escalationLevel 1 (backup role)
//   open/notified --evaluateEscalation(past 2nd threshold)--> escalationLevel 2 (duty manager)

export const STATUS = Object.freeze({
  OPEN: 'open',
  NOTIFIED: 'notified',
  ACKNOWLEDGED: 'acknowledged',
  CLOSED: 'closed',
});

export const ACTOR_TYPE = Object.freeze({
  HUMAN: 'human',
  AGENT: 'agent',
});

// Default escalation policy. Minutes are elapsed waiting time since the
// critical result was raised (createdAt), not since notification.
export const DEFAULT_POLICY = Object.freeze({
  warnAfterMinutes: 10, // near-breach warning state
  escalateAfterMinutes: 15, // level 1: backup role
  escalateAgainAfterMinutes: 30, // level 2: duty manager
  breachAfterMinutes: 15, // unacknowledged past this = breach
});

/**
 * Validate a per-loop threshold policy. Thresholds are configurable per
 * loop (e.g. a tighter policy for potassium than for glucose) but must
 * stay ordered and positive so the state machine can never be configured
 * into nonsense. Returns the merged policy or throws.
 */
export function validatePolicy(policy = {}) {
  const merged = { ...DEFAULT_POLICY, ...policy };
  for (const key of Object.keys(DEFAULT_POLICY)) {
    if (!Number.isFinite(merged[key]) || merged[key] <= 0) {
      throw new Error(`policy.${key} must be a positive number of minutes`);
    }
  }
  if (policy.warnAfterMinutes === undefined && merged.warnAfterMinutes >= merged.escalateAfterMinutes) {
    // Caller tightened escalation without naming a warn point: derive one
    // two-thirds of the way there instead of rejecting their policy.
    merged.warnAfterMinutes = Math.max(0.5, Math.floor((merged.escalateAfterMinutes * 2) / 3));
    if (merged.warnAfterMinutes >= merged.escalateAfterMinutes) {
      merged.warnAfterMinutes = merged.escalateAfterMinutes / 2;
    }
  }
  if (!(merged.warnAfterMinutes < merged.escalateAfterMinutes)) {
    throw new Error('policy.warnAfterMinutes must be before escalateAfterMinutes');
  }
  if (!(merged.escalateAfterMinutes < merged.escalateAgainAfterMinutes)) {
    throw new Error('policy.escalateAfterMinutes must be before escalateAgainAfterMinutes');
  }
  return merged;
}

/**
 * Validate a Confluence SOP link. Format only: an https URL with a host
 * and a path. Dáhùn stores and displays the link; it never fetches it,
 * so no egress permission is needed and a bad link cannot break a loop.
 */
export function validateSopUrl(url) {
  if (url === null || url === undefined || url === '') return { ok: true, url: null };
  let parsed;
  try {
    parsed = new URL(String(url));
  } catch {
    return { ok: false, reason: 'sop-url-not-a-url' };
  }
  if (parsed.protocol !== 'https:') return { ok: false, reason: 'sop-url-must-be-https' };
  if (!parsed.hostname || parsed.pathname === '/') {
    return { ok: false, reason: 'sop-url-needs-host-and-path' };
  }
  return { ok: true, url: parsed.toString() };
}

const MINUTE_MS = 60_000;

function clone(loop) {
  return {
    ...loop,
    policy: { ...loop.policy },
    timeline: loop.timeline.map((event) => ({ ...event })),
    readBackAttempts: loop.readBackAttempts.map((attempt) => ({ ...attempt })),
  };
}

function addEvent(loop, type, at, detail) {
  loop.timeline.push({ type, at, ...(detail ? { detail } : {}) });
}

/**
 * Create a new acknowledgement loop for a critical result.
 * `value` is kept as a string exactly as reported (e.g. "6.8"), with the
 * unit separate, so read-back comparison is well-defined.
 */
export function createLoop({
  id,
  issueKey,
  sampleId,
  analyte,
  value,
  unit,
  severity = 'critical',
  responsibleRole,
  backupRole,
  dutyManagerRole = 'Duty manager',
  sopUrl = null,
  createdAt,
  policy = {},
}) {
  if (!id || !sampleId || !analyte || value === undefined || value === null) {
    throw new Error('createLoop requires id, sampleId, analyte and value');
  }
  if (!responsibleRole || !backupRole) {
    throw new Error('createLoop requires responsibleRole and backupRole');
  }
  if (!Number.isFinite(createdAt)) {
    throw new Error('createLoop requires createdAt (ms since epoch)');
  }
  const sop = validateSopUrl(sopUrl);
  if (!sop.ok) throw new Error(`createLoop invalid sopUrl: ${sop.reason}`);
  const loop = {
    id,
    issueKey: issueKey ?? null,
    sampleId,
    analyte,
    value: String(value),
    unit: unit ?? '',
    severity,
    responsibleRole,
    backupRole,
    dutyManagerRole,
    sopUrl: sop.url,
    status: STATUS.OPEN,
    escalationLevel: 0,
    currentOwnerRole: responsibleRole,
    createdAt,
    notifiedAt: null,
    acknowledgedAt: null,
    acknowledgedBy: null,
    closedAt: null,
    escalatedAt: null,
    policy: validatePolicy(policy),
    readBackAttempts: [],
    timeline: [],
  };
  addEvent(loop, 'raised', createdAt, `${analyte} ${loop.value} ${loop.unit}`.trim());
  return loop;
}

/** Route/notify the current owner. open -> notified. Idempotent once notified. */
export function notifyLoop(loop, now) {
  if (loop.status === STATUS.ACKNOWLEDGED || loop.status === STATUS.CLOSED) {
    return { ok: false, reason: 'already-acknowledged', loop };
  }
  if (loop.status === STATUS.NOTIFIED) {
    return { ok: true, reason: 'already-notified', loop };
  }
  const next = clone(loop);
  next.status = STATUS.NOTIFIED;
  next.notifiedAt = now;
  addEvent(next, 'notified', now, next.currentOwnerRole);
  return { ok: true, reason: 'notified', loop: next };
}

/**
 * Normalise a value for deterministic read-back comparison.
 * - Trims whitespace, lower-cases.
 * - If both sides start with a number, compares numerically, so
 *   "6.8", "6.80" and "6.8 mmol/L" all match a reported "6.8".
 * - Otherwise exact string equality after normalisation.
 */
export function readBackMatches(reportedValue, readBackValue) {
  if (readBackValue === undefined || readBackValue === null) return false;
  const reported = String(reportedValue).trim().toLowerCase();
  const readBack = String(readBackValue).trim().toLowerCase();
  if (readBack === '') return false;
  if (reported === readBack) return true;
  const reportedNum = Number.parseFloat(reported);
  const readBackNum = Number.parseFloat(readBack);
  const reportedIsNumeric = /^[+-]?(\d+\.?\d*|\.\d+)/.test(reported);
  const readBackIsNumeric = /^[+-]?(\d+\.?\d*|\.\d+)/.test(readBack);
  if (reportedIsNumeric && readBackIsNumeric) {
    return Number.isFinite(reportedNum) && reportedNum === readBackNum;
  }
  return false;
}

/**
 * Attempt to acknowledge a loop with a read-back value.
 * actor: { type: 'human' | 'agent', id: string, role?: string }
 *
 * Safety invariant: a non-human actor can NEVER acknowledge. The attempt
 * is refused without mutating the loop, whatever value it supplies.
 * A wrong read-back from a human leaves the loop open and records the
 * attempt. A correct read-back moves open/notified -> acknowledged.
 */
export function acknowledgeLoop(loop, { actor, readBackValue, now }) {
  if (!actor || actor.type !== ACTOR_TYPE.HUMAN) {
    return { ok: false, reason: 'agent-cannot-acknowledge', loop };
  }
  if (loop.status === STATUS.ACKNOWLEDGED) {
    return { ok: false, reason: 'already-acknowledged', loop };
  }
  if (loop.status === STATUS.CLOSED) {
    return { ok: false, reason: 'already-closed', loop };
  }
  const next = clone(loop);
  const matched = readBackMatches(loop.value, readBackValue);
  next.readBackAttempts.push({
    at: now,
    actorId: actor.id ?? null,
    value: readBackValue === undefined || readBackValue === null ? '' : String(readBackValue),
    matched,
  });
  if (!matched) {
    addEvent(next, 'readback-mismatch', now, actor.role ?? actor.id ?? 'human');
    return { ok: false, reason: 'readback-mismatch', loop: next };
  }
  next.status = STATUS.ACKNOWLEDGED;
  next.acknowledgedAt = now;
  next.acknowledgedBy = actor.id ?? null;
  addEvent(next, 'acknowledged', now, actor.role ?? actor.id ?? 'human');
  return { ok: true, reason: 'acknowledged', loop: next };
}

/** Close an acknowledged loop. Human only; never directly from open. */
export function closeLoop(loop, { actor, now }) {
  if (!actor || actor.type !== ACTOR_TYPE.HUMAN) {
    return { ok: false, reason: 'agent-cannot-close', loop };
  }
  if (loop.status !== STATUS.ACKNOWLEDGED) {
    return { ok: false, reason: 'not-acknowledged', loop };
  }
  const next = clone(loop);
  next.status = STATUS.CLOSED;
  next.closedAt = now;
  addEvent(next, 'closed', now, actor.role ?? actor.id ?? 'human');
  return { ok: true, reason: 'closed', loop: next };
}

export function isOpen(loop) {
  return loop.status === STATUS.OPEN || loop.status === STATUS.NOTIFIED;
}

/** Minutes the loop has been waiting (or waited, once acknowledged). */
export function elapsedMinutes(loop, now) {
  const end = loop.acknowledgedAt ?? now;
  return Math.max(0, (end - loop.createdAt) / MINUTE_MS);
}

/** Minutes from raised to acknowledged, or null if not yet acknowledged. */
export function ackMinutes(loop) {
  if (loop.acknowledgedAt === null || loop.acknowledgedAt === undefined) return null;
  return Math.max(0, (loop.acknowledgedAt - loop.createdAt) / MINUTE_MS);
}

/** True when an unacknowledged loop has waited past the breach threshold. */
export function isBreached(loop, now) {
  if (!isOpen(loop)) return false;
  return elapsedMinutes(loop, now) >= loop.policy.breachAfterMinutes;
}

/**
 * Urgency state for display: answered | breached | near-breach | waiting.
 * Near-breach starts at the loop's own warn threshold.
 */
export function urgencyState(loop, now) {
  if (!isOpen(loop)) return 'answered';
  if (isBreached(loop, now)) return 'breached';
  if (elapsedMinutes(loop, now) >= loop.policy.warnAfterMinutes) return 'near-breach';
  return 'waiting';
}

/** Minutes until the next escalation threshold, or null if none remains. */
export function minutesToNextEscalation(loop, now) {
  if (!isOpen(loop)) return null;
  const waited = elapsedMinutes(loop, now);
  const threshold =
    loop.escalationLevel === 0
      ? loop.policy.escalateAfterMinutes
      : loop.escalationLevel === 1
        ? loop.policy.escalateAgainAfterMinutes
        : null;
  if (threshold === null) return null;
  return Math.max(0, Math.round((threshold - waited) * 10) / 10);
}

/** Attach/replace the Confluence SOP link. Format-validated; never fetched. */
export function setSopUrl(loop, url, now) {
  const sop = validateSopUrl(url);
  if (!sop.ok) return { ok: false, reason: sop.reason, loop };
  const next = clone(loop);
  next.sopUrl = sop.url;
  addEvent(next, 'sop-linked', now, sop.url ?? 'cleared');
  return { ok: true, reason: 'sop-linked', loop: next };
}

/** Who owns the next escalation step for an open loop, or null. */
export function nextEscalationOwner(loop) {
  if (!isOpen(loop)) return null;
  if (loop.escalationLevel === 0) return loop.backupRole;
  if (loop.escalationLevel === 1) return loop.dutyManagerRole;
  return null;
}

/**
 * Evaluate escalation for an open loop at time `now`.
 * Level 1 at policy.escalateAfterMinutes -> backup role owns it.
 * Level 2 at policy.escalateAgainAfterMinutes -> duty manager owns it.
 * Acknowledged/closed loops never escalate. Returns { escalated, loop }.
 */
export function evaluateEscalation(loop, now) {
  if (!isOpen(loop)) return { escalated: false, loop };
  const waited = elapsedMinutes(loop, now);
  let targetLevel = loop.escalationLevel;
  if (waited >= loop.policy.escalateAgainAfterMinutes) targetLevel = Math.max(targetLevel, 2);
  else if (waited >= loop.policy.escalateAfterMinutes) targetLevel = Math.max(targetLevel, 1);
  if (targetLevel === loop.escalationLevel) return { escalated: false, loop };

  const next = clone(loop);
  next.escalationLevel = targetLevel;
  next.currentOwnerRole = targetLevel >= 2 ? next.dutyManagerRole : next.backupRole;
  next.escalatedAt = now;
  if (next.status === STATUS.OPEN) {
    next.status = STATUS.NOTIFIED;
    next.notifiedAt = next.notifiedAt ?? now;
  }
  addEvent(next, 'escalated', now, `level ${targetLevel} -> ${next.currentOwnerRole}`);
  return { escalated: true, loop: next };
}

/** Open loops sorted by minutes waiting, longest first. */
export function sortOpenLoops(loops, now) {
  return loops
    .filter(isOpen)
    .slice()
    .sort((a, b) => elapsedMinutes(b, now) - elapsedMinutes(a, now));
}

/** Median acknowledgement time in minutes across acknowledged loops, or null. */
export function medianAckMinutes(loops) {
  const times = loops
    .map(ackMinutes)
    .filter((t) => t !== null)
    .sort((a, b) => a - b);
  if (times.length === 0) return null;
  const mid = Math.floor(times.length / 2);
  if (times.length % 2 === 1) return times[mid];
  return (times[mid - 1] + times[mid]) / 2;
}

/**
 * Read-only report over a set of loops. This is the ONLY shape the Rovo
 * agent / MCP tools expose: reporting, never acknowledgement.
 */
export function summarizeLoops(loops, now) {
  const open = sortOpenLoops(loops, now);
  return {
    generatedAt: now,
    openCount: open.length,
    breachedCount: open.filter((loop) => isBreached(loop, now)).length,
    acknowledgedCount: loops.filter((l) => l.status === STATUS.ACKNOWLEDGED).length,
    closedCount: loops.filter((l) => l.status === STATUS.CLOSED).length,
    medianAckMinutes: medianAckMinutes(loops),
    openLoops: open.map((loop) => ({
      id: loop.id,
      issueKey: loop.issueKey,
      sampleId: loop.sampleId,
      analyte: loop.analyte,
      value: loop.value,
      unit: loop.unit,
      status: loop.status,
      minutesWaiting: Math.round(elapsedMinutes(loop, now) * 10) / 10,
      breached: isBreached(loop, now),
      urgency: urgencyState(loop, now),
      minutesToNextEscalation: minutesToNextEscalation(loop, now),
      policy: { ...loop.policy },
      sopUrl: loop.sopUrl ?? null,
      escalationLevel: loop.escalationLevel,
      currentOwnerRole: loop.currentOwnerRole,
      nextEscalationOwner: nextEscalationOwner(loop),
    })),
  };
}

/**
 * Audit export for one loop: everything needed to reconstruct who was
 * asked, who answered, what was read back, and when escalation fired.
 * Sample IDs only — there is no patient field to leak.
 */
export function exportLoopAudit(loop, now) {
  return {
    issueKey: loop.issueKey,
    sampleId: loop.sampleId,
    analyte: loop.analyte,
    value: loop.value,
    unit: loop.unit,
    severity: loop.severity,
    status: loop.status,
    urgency: urgencyState(loop, now),
    escalationLevel: loop.escalationLevel,
    responsibleRole: loop.responsibleRole,
    backupRole: loop.backupRole,
    dutyManagerRole: loop.dutyManagerRole,
    currentOwnerRole: loop.currentOwnerRole,
    nextEscalationOwner: nextEscalationOwner(loop),
    sopUrl: loop.sopUrl ?? null,
    policy: { ...loop.policy },
    createdAt: new Date(loop.createdAt).toISOString(),
    notifiedAt: loop.notifiedAt ? new Date(loop.notifiedAt).toISOString() : null,
    acknowledgedAt: loop.acknowledgedAt ? new Date(loop.acknowledgedAt).toISOString() : null,
    acknowledgedBy: loop.acknowledgedBy,
    closedAt: loop.closedAt ? new Date(loop.closedAt).toISOString() : null,
    minutesWaiting: Math.round(elapsedMinutes(loop, now) * 10) / 10,
    ackMinutes: ackMinutes(loop),
    readBackAttempts: loop.readBackAttempts.map((a) => ({
      at: new Date(a.at).toISOString(),
      actorId: a.actorId,
      value: a.value,
      matched: a.matched,
    })),
    timeline: loop.timeline.map((e) => ({
      type: e.type,
      at: new Date(e.at).toISOString(),
      minutesAfterRaised: Math.round(((e.at - loop.createdAt) / MINUTE_MS) * 10) / 10,
      ...(e.detail ? { detail: e.detail } : {}),
    })),
  };
}

/** Audit export for a set of loops (JSON-serialisable). */
export function exportLoopsAudit(loops, now) {
  return {
    generatedAt: new Date(now).toISOString(),
    note: 'Dáhùn audit export. Fictional demo data; sample IDs only, no patient names.',
    summary: summarizeLoops(loops, now),
    loops: loops.map((loop) => exportLoopAudit(loop, now)),
  };
}

/** Human-readable audit summary (plain text, paste-ready). */
export function formatAuditText(loops, now) {
  const audit = exportLoopsAudit(loops, now);
  const lines = [
    'Dáhùn — Critical results, answered (audit export)',
    `Generated: ${audit.generatedAt}`,
    `Open: ${audit.summary.openCount} · Breaches: ${audit.summary.breachedCount} · Median acknowledgement: ${
      audit.summary.medianAckMinutes === null ? 'none yet' : `${audit.summary.medianAckMinutes} min`
    }`,
    '',
  ];
  for (const loop of audit.loops) {
    lines.push(
      `${loop.issueKey ?? loop.sampleId} — ${loop.analyte} ${loop.value} ${loop.unit} [${loop.status}/${loop.urgency}]`,
      `  Sample ${loop.sampleId} · with ${loop.currentOwnerRole}` +
        (loop.nextEscalationOwner ? ` · next escalation: ${loop.nextEscalationOwner}` : ''),
      `  Thresholds: warn ${loop.policy.warnAfterMinutes} min, escalate ${loop.policy.escalateAfterMinutes} min, escalate again ${loop.policy.escalateAgainAfterMinutes} min, breach ${loop.policy.breachAfterMinutes} min`,
    );
    if (loop.sopUrl) lines.push(`  SOP: ${loop.sopUrl}`);
    for (const event of loop.timeline) {
      lines.push(
        `  +${event.minutesAfterRaised} min  ${event.type}${event.detail ? ` — ${event.detail}` : ''}`,
      );
    }
    lines.push('');
  }
  lines.push('Fictional demo data. Sample IDs only — no patient names.');
  return lines.join('\n');
}

/**
 * Demo clock: simulated time runs `speed`x faster than real time so an
 * escalation threshold can be demonstrated in seconds, not minutes.
 * Pure: pass realNow explicitly.
 */
export function createDemoClock({ startRealMs, startSimulatedMs, speed = 60 }) {
  if (!(speed > 0)) throw new Error('demo clock speed must be positive');
  return {
    speed,
    startRealMs,
    startSimulatedMs,
    now(realNowMs) {
      return startSimulatedMs + (realNowMs - startRealMs) * speed;
    },
  };
}
