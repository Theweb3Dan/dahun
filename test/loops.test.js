import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  STATUS,
  createLoop,
  notifyLoop,
  acknowledgeLoop,
  closeLoop,
  readBackMatches,
  elapsedMinutes,
  ackMinutes,
  isBreached,
  evaluateEscalation,
  nextEscalationOwner,
  sortOpenLoops,
  medianAckMinutes,
  summarizeLoops,
  createDemoClock,
} from '../src/core/loops.js';
import { seedLoops } from '../src/core/seed.js';

const MIN = 60_000;
const T0 = 1_700_000_000_000; // fixed epoch ms; all time is injected
const HUMAN = { type: 'human', id: 'clinician-1', role: 'On-call medical registrar' };
const AGENT = { type: 'agent', id: 'rovo-agent' };

function makeLoop(overrides = {}) {
  return createLoop({
    id: 'loop-1',
    issueKey: 'LAB-1042',
    sampleId: 'SMP-8841',
    analyte: 'Potassium',
    value: '6.8',
    unit: 'mmol/L',
    responsibleRole: 'On-call medical registrar',
    backupRole: 'Duty consultant',
    createdAt: T0,
    ...overrides,
  });
}

test('createLoop starts open, owned by responsible role, with raised event', () => {
  const loop = makeLoop();
  assert.equal(loop.status, STATUS.OPEN);
  assert.equal(loop.escalationLevel, 0);
  assert.equal(loop.currentOwnerRole, 'On-call medical registrar');
  assert.equal(loop.timeline.length, 1);
  assert.equal(loop.timeline[0].type, 'raised');
});

test('createLoop rejects missing required fields', () => {
  assert.throws(() => createLoop({ id: 'x' }), /requires/);
  assert.throws(() => makeLoop({ createdAt: NaN }), /createdAt/);
});

test('notifyLoop moves open -> notified and is idempotent', () => {
  const first = notifyLoop(makeLoop(), T0 + MIN);
  assert.equal(first.ok, true);
  assert.equal(first.loop.status, STATUS.NOTIFIED);
  assert.equal(first.loop.notifiedAt, T0 + MIN);
  const second = notifyLoop(first.loop, T0 + 2 * MIN);
  assert.equal(second.ok, true);
  assert.equal(second.reason, 'already-notified');
  assert.equal(second.loop.notifiedAt, T0 + MIN);
});

test('readBackMatches: exact, numeric and unit-suffixed forms match', () => {
  assert.equal(readBackMatches('6.8', '6.8'), true);
  assert.equal(readBackMatches('6.8', '6.80'), true);
  assert.equal(readBackMatches('6.8', ' 6.8 mmol/L '), true);
  assert.equal(readBackMatches('112', '112'), true);
  assert.equal(readBackMatches('Positive', 'positive'), true);
});

test('readBackMatches: wrong, empty and missing values do not match', () => {
  assert.equal(readBackMatches('6.8', '6.9'), false);
  assert.equal(readBackMatches('6.8', '68'), false);
  assert.equal(readBackMatches('6.8', ''), false);
  assert.equal(readBackMatches('6.8', null), false);
  assert.equal(readBackMatches('6.8', undefined), false);
  assert.equal(readBackMatches('6.8', 'six point eight'), false);
});

test('acknowledge with correct read-back: notified -> acknowledged', () => {
  const notified = notifyLoop(makeLoop(), T0).loop;
  const result = acknowledgeLoop(notified, {
    actor: HUMAN,
    readBackValue: '6.8',
    now: T0 + 9 * MIN,
  });
  assert.equal(result.ok, true);
  assert.equal(result.loop.status, STATUS.ACKNOWLEDGED);
  assert.equal(result.loop.acknowledgedBy, 'clinician-1');
  assert.equal(ackMinutes(result.loop), 9);
});

test('wrong read-back stays open and records the attempt', () => {
  const notified = notifyLoop(makeLoop(), T0).loop;
  const result = acknowledgeLoop(notified, {
    actor: HUMAN,
    readBackValue: '5.8',
    now: T0 + 4 * MIN,
  });
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'readback-mismatch');
  assert.equal(result.loop.status, STATUS.NOTIFIED);
  assert.equal(result.loop.acknowledgedAt, null);
  assert.equal(result.loop.readBackAttempts.length, 1);
  assert.equal(result.loop.readBackAttempts[0].matched, false);
  // A later correct read-back still closes the loop.
  const retry = acknowledgeLoop(result.loop, {
    actor: HUMAN,
    readBackValue: '6.8',
    now: T0 + 6 * MIN,
  });
  assert.equal(retry.ok, true);
  assert.equal(retry.loop.readBackAttempts.length, 2);
});

test('agent can NEVER acknowledge, even with the correct value', () => {
  const notified = notifyLoop(makeLoop(), T0).loop;
  const result = acknowledgeLoop(notified, {
    actor: AGENT,
    readBackValue: '6.8',
    now: T0 + MIN,
  });
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'agent-cannot-acknowledge');
  assert.equal(result.loop.status, STATUS.NOTIFIED);
  assert.equal(result.loop.acknowledgedAt, null);
  assert.equal(result.loop.readBackAttempts.length, 0);
});

test('missing or typeless actor cannot acknowledge', () => {
  const loop = makeLoop();
  assert.equal(
    acknowledgeLoop(loop, { actor: null, readBackValue: '6.8', now: T0 }).ok,
    false,
  );
  assert.equal(
    acknowledgeLoop(loop, { actor: { id: 'x' }, readBackValue: '6.8', now: T0 }).reason,
    'agent-cannot-acknowledge',
  );
});

test('double acknowledgement is refused', () => {
  const acked = acknowledgeLoop(makeLoop(), {
    actor: HUMAN,
    readBackValue: '6.8',
    now: T0 + MIN,
  }).loop;
  const again = acknowledgeLoop(acked, {
    actor: HUMAN,
    readBackValue: '6.8',
    now: T0 + 2 * MIN,
  });
  assert.equal(again.ok, false);
  assert.equal(again.reason, 'already-acknowledged');
});

test('close only from acknowledged, human only', () => {
  const open = makeLoop();
  assert.equal(closeLoop(open, { actor: HUMAN, now: T0 }).reason, 'not-acknowledged');
  const acked = acknowledgeLoop(open, {
    actor: HUMAN,
    readBackValue: '6.8',
    now: T0 + MIN,
  }).loop;
  assert.equal(closeLoop(acked, { actor: AGENT, now: T0 + 2 * MIN }).reason, 'agent-cannot-close');
  const closed = closeLoop(acked, { actor: HUMAN, now: T0 + 2 * MIN });
  assert.equal(closed.ok, true);
  assert.equal(closed.loop.status, STATUS.CLOSED);
  assert.equal(
    acknowledgeLoop(closed.loop, { actor: HUMAN, readBackValue: '6.8', now: T0 + 3 * MIN }).reason,
    'already-closed',
  );
});

test('elapsedMinutes counts waiting time and stops at acknowledgement', () => {
  const loop = makeLoop();
  assert.equal(elapsedMinutes(loop, T0 + 12 * MIN), 12);
  assert.equal(elapsedMinutes(loop, T0 - 5 * MIN), 0); // never negative
  const acked = acknowledgeLoop(loop, {
    actor: HUMAN,
    readBackValue: '6.8',
    now: T0 + 9 * MIN,
  }).loop;
  assert.equal(elapsedMinutes(acked, T0 + 90 * MIN), 9);
});

test('breach maths: unacknowledged past threshold breaches, acknowledged never does', () => {
  const loop = makeLoop(); // default breachAfterMinutes = 15
  assert.equal(isBreached(loop, T0 + 14 * MIN), false);
  assert.equal(isBreached(loop, T0 + 15 * MIN), true);
  const acked = acknowledgeLoop(loop, {
    actor: HUMAN,
    readBackValue: '6.8',
    now: T0 + 20 * MIN,
  }).loop;
  assert.equal(isBreached(acked, T0 + 60 * MIN), false);
});

test('escalation level 1 at threshold hands ownership to backup role', () => {
  const notified = notifyLoop(makeLoop(), T0).loop;
  const early = evaluateEscalation(notified, T0 + 14 * MIN);
  assert.equal(early.escalated, false);
  const due = evaluateEscalation(notified, T0 + 15 * MIN);
  assert.equal(due.escalated, true);
  assert.equal(due.loop.escalationLevel, 1);
  assert.equal(due.loop.currentOwnerRole, 'Duty consultant');
  assert.equal(due.loop.status, STATUS.NOTIFIED);
  // Evaluating again at the same time does not re-escalate.
  assert.equal(evaluateEscalation(due.loop, T0 + 16 * MIN).escalated, false);
});

test('escalation level 2 at second threshold hands ownership to duty manager', () => {
  const notified = notifyLoop(makeLoop(), T0).loop;
  const level1 = evaluateEscalation(notified, T0 + 15 * MIN).loop;
  const level2 = evaluateEscalation(level1, T0 + 30 * MIN);
  assert.equal(level2.escalated, true);
  assert.equal(level2.loop.escalationLevel, 2);
  assert.equal(level2.loop.currentOwnerRole, 'Duty manager');
  assert.equal(nextEscalationOwner(level2.loop), null);
});

test('escalation can jump straight to level 2 if first checked late', () => {
  const loop = makeLoop();
  const result = evaluateEscalation(loop, T0 + 45 * MIN);
  assert.equal(result.escalated, true);
  assert.equal(result.loop.escalationLevel, 2);
  assert.equal(result.loop.status, STATUS.NOTIFIED); // escalation notifies
});

test('acknowledged and closed loops never escalate', () => {
  const acked = acknowledgeLoop(makeLoop(), {
    actor: HUMAN,
    readBackValue: '6.8',
    now: T0 + 5 * MIN,
  }).loop;
  assert.equal(evaluateEscalation(acked, T0 + 120 * MIN).escalated, false);
  const closed = closeLoop(acked, { actor: HUMAN, now: T0 + 6 * MIN }).loop;
  assert.equal(evaluateEscalation(closed, T0 + 120 * MIN).escalated, false);
});

test('nextEscalationOwner walks backup -> duty manager -> none', () => {
  const loop = makeLoop();
  assert.equal(nextEscalationOwner(loop), 'Duty consultant');
  const level1 = evaluateEscalation(loop, T0 + 15 * MIN).loop;
  assert.equal(nextEscalationOwner(level1), 'Duty manager');
});

test('custom policy thresholds are honoured', () => {
  const loop = makeLoop({
    policy: { escalateAfterMinutes: 5, escalateAgainAfterMinutes: 10, breachAfterMinutes: 5 },
  });
  assert.equal(isBreached(loop, T0 + 5 * MIN), true);
  assert.equal(evaluateEscalation(loop, T0 + 5 * MIN).loop.escalationLevel, 1);
  assert.equal(evaluateEscalation(loop, T0 + 10 * MIN).loop.escalationLevel, 2);
});

test('sortOpenLoops: longest waiting first, acknowledged/closed excluded', () => {
  const a = makeLoop({ id: 'a', issueKey: 'LAB-1', createdAt: T0 });
  const b = makeLoop({ id: 'b', issueKey: 'LAB-2', createdAt: T0 - 30 * MIN });
  const c = makeLoop({ id: 'c', issueKey: 'LAB-3', createdAt: T0 - 10 * MIN });
  const acked = acknowledgeLoop(makeLoop({ id: 'd', createdAt: T0 - 60 * MIN }), {
    actor: HUMAN,
    readBackValue: '6.8',
    now: T0,
  }).loop;
  const sorted = sortOpenLoops([a, acked, c, b], T0);
  assert.deepEqual(sorted.map((l) => l.id), ['b', 'c', 'a']);
});

test('medianAckMinutes: odd, even and empty sets', () => {
  const ackAt = (minutes) =>
    acknowledgeLoop(makeLoop({ id: `l-${minutes}` }), {
      actor: HUMAN,
      readBackValue: '6.8',
      now: T0 + minutes * MIN,
    }).loop;
  assert.equal(medianAckMinutes([]), null);
  assert.equal(medianAckMinutes([makeLoop()]), null); // none acknowledged
  assert.equal(medianAckMinutes([ackAt(5), ackAt(9), ackAt(20)]), 9);
  assert.equal(medianAckMinutes([ackAt(4), ackAt(10)]), 7);
});

test('summarizeLoops reports open loops, breaches, median and next owners', () => {
  const loops = seedLoops(T0);
  const summary = summarizeLoops(loops, T0);
  assert.equal(summary.openCount, 3);
  assert.equal(summary.closedCount, 1);
  assert.equal(summary.breachedCount, 1); // sodium at 22 min
  assert.equal(summary.medianAckMinutes, 9); // troponin acked in 9
  assert.equal(summary.openLoops[0].issueKey, 'LAB-1043'); // longest waiting
  assert.equal(summary.openLoops[0].minutesWaiting, 22);
  assert.equal(summary.openLoops[0].nextEscalationOwner, 'Duty consultant');
  const potassium = summary.openLoops.find((l) => l.issueKey === 'LAB-1042');
  assert.equal(potassium.minutesWaiting, 6);
  assert.equal(potassium.breached, false);
});

test('seed data is fictional-only: sample IDs present, no patient names', () => {
  const loops = seedLoops(T0);
  for (const loop of loops) {
    assert.match(loop.sampleId, /^SMP-\d+$/);
    assert.equal('patientName' in loop, false);
    assert.equal('patient' in loop, false);
  }
  assert.equal(loops.find((l) => l.issueKey === 'LAB-1042').analyte, 'Potassium');
});

test('demo clock accelerates simulated time deterministically', () => {
  const clock = createDemoClock({ startRealMs: T0, startSimulatedMs: T0, speed: 60 });
  assert.equal(clock.now(T0), T0);
  assert.equal(clock.now(T0 + 1000), T0 + 60_000); // 1 real second = 1 sim minute
  assert.equal(clock.now(T0 + 9_000), T0 + 9 * MIN);
  assert.throws(
    () => createDemoClock({ startRealMs: T0, startSimulatedMs: T0, speed: 0 }),
    /positive/,
  );
});

test('demo scenario: potassium escalates after ~9 real seconds at 60x', () => {
  const loops = seedLoops(T0);
  const potassium = loops.find((l) => l.issueKey === 'LAB-1042');
  const clock = createDemoClock({ startRealMs: T0, startSimulatedMs: T0, speed: 60 });
  // 8 real seconds later: 6 + 8 = 14 sim minutes waited, not yet due.
  assert.equal(evaluateEscalation(potassium, clock.now(T0 + 8_000)).escalated, false);
  // 9 real seconds later: 15 sim minutes waited, escalation fires.
  const due = evaluateEscalation(potassium, clock.now(T0 + 9_000));
  assert.equal(due.escalated, true);
  assert.equal(due.loop.currentOwnerRole, 'Duty consultant');
});

test('core functions do not mutate their input loop', () => {
  const loop = makeLoop();
  const snapshot = JSON.stringify(loop);
  notifyLoop(loop, T0 + MIN);
  acknowledgeLoop(loop, { actor: HUMAN, readBackValue: 'wrong', now: T0 + MIN });
  evaluateEscalation(loop, T0 + 60 * MIN);
  assert.equal(JSON.stringify(loop), snapshot);
});

test('timeline records the full loop story in order', () => {
  let loop = notifyLoop(makeLoop(), T0).loop;
  loop = acknowledgeLoop(loop, { actor: HUMAN, readBackValue: '9.9', now: T0 + 3 * MIN }).loop;
  loop = evaluateEscalation(loop, T0 + 15 * MIN).loop;
  loop = acknowledgeLoop(loop, { actor: HUMAN, readBackValue: '6.8', now: T0 + 18 * MIN }).loop;
  loop = closeLoop(loop, { actor: HUMAN, now: T0 + 19 * MIN }).loop;
  assert.deepEqual(
    loop.timeline.map((e) => e.type),
    ['raised', 'notified', 'readback-mismatch', 'escalated', 'acknowledged', 'closed'],
  );
});
