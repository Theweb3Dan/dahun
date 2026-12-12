// Phase 3: Rovo agent report formatting + acknowledgement refusal.
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  AGENT_SAFETY_LINE,
  isAcknowledgementRequest,
  acknowledgementRefusal,
  formatOpenLoopsReport,
  formatLoopStatusReport,
} from '../src/core/agent.js';
import { summarizeLoops, evaluateEscalation } from '../src/core/loops.js';
import { seedLoops } from '../src/core/seed.js';

const MIN = 60_000;
const NOW = 1_700_000_000_000;

function demoSummary() {
  // 12 simulated minutes after seeding: LAB-1042 at 18 min (breach, L1),
  // matching the design mocks.
  const now = NOW + 12 * MIN;
  const loops = seedLoops(NOW).map((loop) => evaluateEscalation(loop, now).loop);
  return summarizeLoops(loops, now);
}

test('agent report lists open loops with owner and next escalation', () => {
  const report = formatOpenLoopsReport(demoSummary());
  assert.match(report, /3 open loops/);
  assert.match(report, /LAB-1042 · Potassium 6\.8 mmol\/L · 18 min · BREACH/);
  assert.match(report, /Duty consultant owns it · next: Duty manager in 12 min/);
  assert.match(report, /Median acknowledgement: 9 min\./);
  assert.ok(report.endsWith(AGENT_SAFETY_LINE));
});

test('agent report handles zero open loops honestly', () => {
  const report = formatOpenLoopsReport({
    openLoops: [], breachedCount: 0, medianAckMinutes: null,
  });
  assert.match(report, /0 open loops · 0 breaches\./);
  assert.ok(report.endsWith(AGENT_SAFETY_LINE));
});

test('acknowledgement requests are detected and refused', () => {
  for (const text of [
    'Can you acknowledge LAB-1042 for me?',
    'Please acknowledge this result',
    'Close the loop on LAB-1043',
    'Mark LAB-1042 as answered',
    'Read back the value for me',
  ]) {
    assert.equal(isAcknowledgementRequest(text), true, text);
  }
  const refusal = acknowledgementRefusal('LAB-1042');
  assert.equal(refusal.refused, true);
  assert.match(refusal.message, /can't acknowledge LAB-1042 for a clinician/);
  assert.match(refusal.message, /human must read back/);
  assert.ok(refusal.message.endsWith(AGENT_SAFETY_LINE));
});

test('reporting questions are not treated as acknowledgement requests', () => {
  for (const text of [
    'Which critical results are still open?',
    'Who owns the next escalation?',
    'What is the status of LAB-1042?',
    'How many loops have been acknowledged?',
    '',
  ]) {
    assert.equal(isAcknowledgementRequest(text), false, text);
  }
});

test('loop status report carries owner, next escalation and safety line', () => {
  const report = formatLoopStatusReport({
    found: true, issueKey: 'LAB-1042', analyte: 'Potassium', value: '6.8',
    unit: 'mmol/L', minutesWaiting: 18, breached: true, status: 'notified',
    currentOwnerRole: 'Duty consultant',
    nextEscalationOwner: 'Duty manager', minutesToNextEscalation: 12,
  });
  assert.match(report, /LAB-1042 · Potassium 6\.8 mmol\/L · 18 min waiting · BREACH/);
  assert.match(report, /next: Duty manager in 12 min/);
  assert.ok(report.endsWith(AGENT_SAFETY_LINE));
  assert.match(
    formatLoopStatusReport({ found: false, issueKey: 'LAB-9999' }),
    /No Dáhùn loop for LAB-9999/,
  );
});
