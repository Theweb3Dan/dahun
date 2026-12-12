// Phase 2 tests: per-loop thresholds, SOP links, urgency, audit export.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createLoop,
  notifyLoop,
  acknowledgeLoop,
  evaluateEscalation,
  urgencyState,
  minutesToNextEscalation,
  validatePolicy,
  validateSopUrl,
  setSopUrl,
  exportLoopAudit,
  exportLoopsAudit,
  formatAuditText,
  summarizeLoops,
} from '../src/core/loops.js';
import { seedLoops } from '../src/core/seed.js';

const MIN = 60_000;
const T0 = 1_700_000_000_000;
const HUMAN = { type: 'human', id: 'clinician-1', role: 'Registrar' };

function makeLoop(overrides = {}) {
  return createLoop({
    id: 'loop-1',
    issueKey: 'LAB-1',
    sampleId: 'SMP-1',
    analyte: 'Potassium',
    value: '6.8',
    unit: 'mmol/L',
    responsibleRole: 'Registrar',
    backupRole: 'Consultant',
    createdAt: T0,
    ...overrides,
  });
}

test('per-loop thresholds: tighter policy escalates sooner', () => {
  const tight = notifyLoop(
    makeLoop({ policy: { warnAfterMinutes: 2, escalateAfterMinutes: 5, escalateAgainAfterMinutes: 9, breachAfterMinutes: 5 } }),
    T0,
  ).loop;
  assert.equal(evaluateEscalation(tight, T0 + 4 * MIN).escalated, false);
  const at5 = evaluateEscalation(tight, T0 + 5 * MIN);
  assert.equal(at5.escalated, true);
  assert.equal(at5.loop.escalationLevel, 1);
  assert.equal(evaluateEscalation(at5.loop, T0 + 9 * MIN).loop.escalationLevel, 2);
  // Default-policy loop at the same age has not escalated.
  const standard = notifyLoop(makeLoop(), T0).loop;
  assert.equal(evaluateEscalation(standard, T0 + 9 * MIN).escalated, false);
});

test('validatePolicy rejects unordered or non-positive thresholds', () => {
  assert.throws(() => validatePolicy({ warnAfterMinutes: 20 }), /warnAfterMinutes/);
  assert.throws(() => validatePolicy({ escalateAgainAfterMinutes: 10 }), /escalateAgainAfterMinutes/);
  assert.throws(() => validatePolicy({ breachAfterMinutes: 0 }), /breachAfterMinutes/);
  assert.throws(() => makeLoop({ policy: { warnAfterMinutes: -1 } }), /warnAfterMinutes/);
  assert.equal(validatePolicy({}).warnAfterMinutes, 10);
});

test('urgencyState walks waiting -> near-breach -> breached -> answered', () => {
  const loop = notifyLoop(makeLoop(), T0).loop;
  assert.equal(urgencyState(loop, T0 + 5 * MIN), 'waiting');
  assert.equal(urgencyState(loop, T0 + 10 * MIN), 'near-breach');
  assert.equal(urgencyState(loop, T0 + 15 * MIN), 'breached');
  const acked = acknowledgeLoop(loop, { actor: HUMAN, readBackValue: '6.8', now: T0 + 16 * MIN }).loop;
  assert.equal(urgencyState(acked, T0 + 60 * MIN), 'answered');
});

test('minutesToNextEscalation counts down per level, null at top', () => {
  const loop = notifyLoop(makeLoop(), T0).loop;
  assert.equal(minutesToNextEscalation(loop, T0 + 6 * MIN), 9);
  const l1 = evaluateEscalation(loop, T0 + 15 * MIN).loop;
  assert.equal(minutesToNextEscalation(l1, T0 + 20 * MIN), 10);
  const l2 = evaluateEscalation(l1, T0 + 30 * MIN).loop;
  assert.equal(minutesToNextEscalation(l2, T0 + 31 * MIN), null);
});

test('SOP URL validation: https with host+path only', () => {
  assert.equal(validateSopUrl(null).ok, true);
  assert.equal(validateSopUrl('https://example.atlassian.net/wiki/spaces/LAB/pages/1/SOP').ok, true);
  assert.equal(validateSopUrl('http://example.atlassian.net/wiki/x').ok, false);
  assert.equal(validateSopUrl('not a url').ok, false);
  assert.equal(validateSopUrl('https://example.atlassian.net/').ok, false);
  assert.throws(() => makeLoop({ sopUrl: 'http://insecure.example/sop' }), /sopUrl/);
});

test('setSopUrl stores validated link, rejects bad format, logs timeline', () => {
  const loop = makeLoop();
  const good = setSopUrl(loop, 'https://example.atlassian.net/wiki/spaces/LAB/pages/9/SOP', T0 + MIN);
  assert.equal(good.ok, true);
  assert.match(good.loop.sopUrl, /pages\/9\/SOP/);
  assert.equal(good.loop.timeline.at(-1).type, 'sop-linked');
  const bad = setSopUrl(loop, 'javascript:alert(1)', T0 + MIN);
  assert.equal(bad.ok, false);
  assert.equal(bad.loop.sopUrl, null);
});

test('seed loops carry SOP links and per-loop policies', () => {
  const loops = seedLoops(T0);
  const open = loops.filter((l) => l.status === 'open' || l.status === 'notified');
  assert.ok(open.every((l) => l.sopUrl && l.sopUrl.startsWith('https://example.atlassian.net/wiki/')));
  const sodium = loops.find((l) => l.issueKey === 'LAB-1043');
  assert.equal(sodium.policy.escalateAfterMinutes, 10);
  // Sodium (22 min old, tight policy) jumps straight to level 2.
  assert.equal(evaluateEscalation(sodium, T0).loop.escalationLevel, 2);
});

test('audit export reconstructs the loop story, sample IDs only', () => {
  let loop = notifyLoop(
    makeLoop({ sopUrl: 'https://example.atlassian.net/wiki/spaces/LAB/pages/1/SOP' }),
    T0,
  ).loop;
  loop = acknowledgeLoop(loop, { actor: HUMAN, readBackValue: '5.8', now: T0 + 3 * MIN }).loop;
  loop = acknowledgeLoop(loop, { actor: HUMAN, readBackValue: '6.8', now: T0 + 7 * MIN }).loop;
  const audit = exportLoopAudit(loop, T0 + 8 * MIN);
  assert.equal(audit.sampleId, 'SMP-1');
  assert.equal(audit.ackMinutes, 7);
  assert.equal(audit.readBackAttempts.length, 2);
  assert.equal(audit.readBackAttempts[0].matched, false);
  assert.equal(audit.readBackAttempts[1].matched, true);
  assert.deepEqual(
    audit.timeline.map((e) => e.type),
    ['raised', 'notified', 'readback-mismatch', 'acknowledged'],
  );
  assert.equal(audit.timeline[3].minutesAfterRaised, 7);
  assert.ok(!JSON.stringify(audit).toLowerCase().includes('patient'));
});

test('exportLoopsAudit + formatAuditText are JSON/text safe', () => {
  const loops = seedLoops(T0);
  const audit = exportLoopsAudit(loops, T0);
  assert.equal(audit.loops.length, 4);
  assert.doesNotThrow(() => JSON.stringify(audit));
  const text = formatAuditText(loops, T0);
  assert.match(text, /Dáhùn — Critical results, answered \(audit export\)/);
  assert.match(text, /LAB-1042 — Potassium 6\.8 mmol\/L/);
  assert.match(text, /SOP: https:\/\/example\.atlassian\.net/);
  assert.match(text, /no patient names/);
});

test('summarizeLoops exposes urgency, thresholds and SOP for the UI', () => {
  const summary = summarizeLoops(seedLoops(T0), T0);
  const k = summary.openLoops.find((l) => l.issueKey === 'LAB-1042');
  assert.equal(k.urgency, 'waiting');
  assert.equal(k.minutesToNextEscalation, 9);
  assert.equal(k.policy.warnAfterMinutes, 10);
  assert.match(k.sopUrl, /Critical\+potassium\+SOP/);
});
