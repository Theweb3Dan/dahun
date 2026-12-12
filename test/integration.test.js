// Integration tests: store + resolvers + agent actions wired together
// against in-memory Forge stubs (@forge/kvs, @forge/resolver via
// test/helpers/forge-loader.mjs). No Atlassian account needed; this
// proves the modules compose, not that Forge itself behaves — live
// behaviour stays on the morning checklist.

import { test, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

register('./helpers/forge-loader.mjs', import.meta.url);

let store;
let resolvers;
let actions;
let agentCore;

function kvsMap() {
  if (!globalThis.__dahunKvsStore) globalThis.__dahunKvsStore = new Map();
  return globalThis.__dahunKvsStore;
}

before(async () => {
  store = await import('../src/store.js');
  resolvers = (await import('../src/resolvers/index.js')).handler;
  actions = await import('../src/actions.js');
  agentCore = await import('../src/core/agent.js');
});

beforeEach(() => {
  kvsMap().clear();
});

/** Advance the 60x demo clock by simulated minutes without waiting. */
function advanceDemoClock(simulatedMinutes) {
  const clock = kvsMap().get('dahun:demo-clock');
  assert.ok(clock, 'demo clock must exist before advancing');
  // 1 real second = 1 simulated minute, so shifting startRealMs back
  // by N seconds moves simulated now forward by N minutes.
  clock.startRealMs -= simulatedMinutes * 1000;
  kvsMap().set('dahun:demo-clock', clock);
}

test('store seeds fictional demo loops on empty KVS and persists them', async () => {
  const loops = await store.loadLoops();
  assert.equal(loops.length, 4);
  assert.deepEqual(
    loops.map((l) => l.issueKey).sort(),
    ['LAB-1039', 'LAB-1042', 'LAB-1043', 'LAB-1044'],
  );
  assert.ok(kvsMap().has('dahun:loops'), 'seed is written back to KVS');
  assert.ok(kvsMap().has('dahun:demo-clock'), 'demo clock is initialised');
  // Second load returns the persisted set, not a reseed.
  const again = await store.loadLoops();
  assert.deepEqual(again.map((l) => l.id), loops.map((l) => l.id));
});

test('evaluate-on-read escalates due loops and persists the change', async () => {
  await store.loadLoops(); // seed at simulated now
  advanceDemoClock(20); // LAB-1042: 6 -> 26 min; LAB-1043: 22 -> 42 min
  const { loops } = await store.loadLoopsWithEscalation();
  const potassium = loops.find((l) => l.issueKey === 'LAB-1042');
  const sodium = loops.find((l) => l.issueKey === 'LAB-1043');
  assert.equal(potassium.escalationLevel, 1);
  assert.equal(potassium.currentOwnerRole, 'Duty consultant');
  assert.equal(sodium.escalationLevel, 2, 'sodium jumps to duty manager level');
  assert.ok(potassium.timeline.some((e) => e.type === 'escalated'));
  // Persisted: a fresh read sees the escalation without re-evaluating.
  const persisted = kvsMap().get('dahun:loops');
  assert.equal(
    persisted.find((l) => l.issueKey === 'LAB-1042').escalationLevel,
    1,
  );
});

test('resolver getIssueLoop returns the loop for the context issue', async () => {
  const res = await resolvers.getIssueLoop({
    context: { extension: { issue: { key: 'LAB-1043' } } },
  });
  assert.equal(res.loop.issueKey, 'LAB-1043');
  assert.equal(res.loop.analyte, 'Sodium');
  assert.ok(res.loop.minutesWaiting > 20);
});

test('resolver acknowledge: wrong read-back stays open and is recorded', async () => {
  const res = await resolvers.acknowledge({
    payload: { loopId: 'loop-lab-1042', readBackValue: '5.8' },
    context: { accountId: 'clinician-1' },
  });
  assert.equal(res.ok, false);
  assert.equal(res.reason, 'readback-mismatch');
  assert.equal(res.loop.status, 'notified', 'loop remains open');
  assert.equal(res.loop.readBackAttempts.length, 1);
  assert.equal(res.loop.readBackAttempts[0].matched, false);
  assert.ok(res.loop.timeline.some((e) => e.type === 'readback-mismatch'));
});

test('resolver acknowledge: correct read-back acknowledges, then close works', async () => {
  const ack = await resolvers.acknowledge({
    payload: { loopId: 'loop-lab-1042', readBackValue: '6.8' },
    context: { accountId: 'clinician-1' },
  });
  assert.equal(ack.ok, true);
  assert.equal(ack.loop.status, 'acknowledged');
  assert.equal(ack.loop.acknowledgedBy, 'clinician-1');

  const closed = await resolvers.closeLoop({
    payload: { loopId: 'loop-lab-1042' },
    context: { accountId: 'clinician-1' },
  });
  assert.equal(closed.ok, true);
  assert.equal(closed.loop.status, 'closed');
});

test('resolver acknowledge: unknown loop id is a clean refusal', async () => {
  const res = await resolvers.acknowledge({
    payload: { loopId: 'loop-nope', readBackValue: '6.8' },
    context: { accountId: 'clinician-1' },
  });
  assert.deepEqual(res, { ok: false, reason: 'loop-not-found' });
});

test('resolver dashboard summarises open loops longest-waiting first', async () => {
  const dash = await resolvers.getDashboard({});
  assert.equal(dash.openCount, 3);
  assert.equal(dash.openLoops[0].issueKey, 'LAB-1043', 'oldest loop first');
  assert.equal(dash.medianAckMinutes, 9);
  assert.ok(dash.breachedCount >= 1);
});

test('agent action listOpenLoops reports with safety line, read-only', async () => {
  const res = await actions.listOpenLoops({});
  assert.equal(res.openCount, 3);
  assert.match(res.report, /LAB-1043/);
  assert.match(res.report, /The agent reports\. The human answers\./);
  assert.match(res.note, /Read-only/);
});

test('agent action getLoopStatus reports one loop; unknown key is honest', async () => {
  const found = await actions.getLoopStatus({ issueKey: 'LAB-1042' });
  assert.equal(found.found, true);
  assert.equal(found.analyte, 'Potassium');
  assert.match(found.report, /LAB-1042/);

  const missing = await actions.getLoopStatus({ issueKey: 'LAB-9999' });
  assert.equal(missing.found, false);
  assert.match(missing.message, /No Dáhùn loop/);
});

test('agent surface has no acknowledge/close capability to call', async () => {
  const exported = Object.keys(actions).sort();
  assert.deepEqual(exported, ['findSop', 'getLoopStatus', 'listOpenLoops']);
  // And the deterministic refusal fires for acknowledgement requests.
  assert.equal(
    agentCore.isAcknowledgementRequest('Can you acknowledge LAB-1042 for me?'),
    true,
  );
  const refusal = agentCore.acknowledgementRefusal('LAB-1042');
  assert.equal(refusal.refused, true);
  assert.match(refusal.message, /The agent reports\. The human answers\./);
  // Reporting questions are not misclassified as requests.
  assert.equal(
    agentCore.isAcknowledgementRequest('Which results are still unacknowledged?'),
    false,
  );
});

test('resetDemo reseeds a fresh fictional set and clock', async () => {
  await resolvers.acknowledge({
    payload: { loopId: 'loop-lab-1042', readBackValue: '6.8' },
    context: { accountId: 'clinician-1' },
  });
  const dash = await resolvers.resetDemo({});
  assert.equal(dash.openCount, 3, 'acknowledged loop is open again after reset');
  const res = await resolvers.getIssueLoop({
    context: { extension: { issue: { key: 'LAB-1042' } } },
  });
  assert.equal(res.loop.status, 'notified');
  assert.equal(res.loop.readBackAttempts.length, 0);
});
