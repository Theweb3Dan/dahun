// Seeded fictional demo data for Dáhùn.
// Every sample ID, value and role here is invented for demonstration.
// No patient names, no real results, nothing clinical is decided here.

import { createLoop, notifyLoop, acknowledgeLoop, closeLoop } from './loops.js';

const MINUTE_MS = 60_000;

/**
 * Build the demo loop set relative to `baseMs` (simulated "now" at seed
 * time). Ages are chosen so the dashboard and escalation demo read well:
 * - LAB-1042 potassium: raised 6 min ago, notified, inside threshold.
 *   With the 60x demo clock it crosses the 15-minute escalation
 *   threshold after ~9 real seconds.
 * - LAB-1043 sodium: raised 22 min ago, already past the first
 *   threshold, so the first evaluation escalates it to the backup.
 * - LAB-1044 glucose: raised 3 min ago, still open/unnotified.
 * - LAB-1039 troponin: acknowledged in 9 minutes and closed, so the
 *   median acknowledgement time has something honest to show.
 */
export function seedLoops(baseMs) {
  const potassium = notifyLoop(
    createLoop({
      id: 'loop-lab-1042',
      issueKey: 'LAB-1042',
      sampleId: 'SMP-8841',
      analyte: 'Potassium',
      value: '6.8',
      unit: 'mmol/L',
      responsibleRole: 'On-call medical registrar',
      backupRole: 'Duty consultant',
      sopUrl: 'https://example.atlassian.net/wiki/spaces/LAB/pages/1001/Critical+potassium+SOP',
      policy: { warnAfterMinutes: 10, escalateAfterMinutes: 15, escalateAgainAfterMinutes: 30, breachAfterMinutes: 15 },
      createdAt: baseMs - 6 * MINUTE_MS,
    }),
    baseMs - 6 * MINUTE_MS,
  ).loop;

  const sodium = notifyLoop(
    createLoop({
      id: 'loop-lab-1043',
      issueKey: 'LAB-1043',
      sampleId: 'SMP-8842',
      analyte: 'Sodium',
      value: '112',
      unit: 'mmol/L',
      responsibleRole: 'Acute medicine registrar',
      backupRole: 'Duty consultant',
      sopUrl: 'https://example.atlassian.net/wiki/spaces/LAB/pages/1002/Critical+sodium+SOP',
      // Tighter per-loop policy: sodium escalates sooner than the default.
      policy: { warnAfterMinutes: 5, escalateAfterMinutes: 10, escalateAgainAfterMinutes: 20, breachAfterMinutes: 10 },
      createdAt: baseMs - 22 * MINUTE_MS,
    }),
    baseMs - 22 * MINUTE_MS,
  ).loop;

  const glucose = createLoop({
    id: 'loop-lab-1044',
    issueKey: 'LAB-1044',
    sampleId: 'SMP-8843',
    analyte: 'Glucose',
    value: '1.9',
    unit: 'mmol/L',
    responsibleRole: 'On-call medical registrar',
    backupRole: 'Duty consultant',
    sopUrl: 'https://example.atlassian.net/wiki/spaces/LAB/pages/1003/Critical+glucose+SOP',
    policy: { warnAfterMinutes: 8, escalateAfterMinutes: 12, escalateAgainAfterMinutes: 25, breachAfterMinutes: 12 },
    createdAt: baseMs - 3 * MINUTE_MS,
  });

  let troponin = notifyLoop(
    createLoop({
      id: 'loop-lab-1039',
      issueKey: 'LAB-1039',
      sampleId: 'SMP-8830',
      analyte: 'Troponin I',
      value: '1840',
      unit: 'ng/L',
      responsibleRole: 'Cardiology registrar',
      backupRole: 'Duty consultant',
      createdAt: baseMs - 48 * MINUTE_MS,
    }),
    baseMs - 48 * MINUTE_MS,
  ).loop;
  troponin = acknowledgeLoop(troponin, {
    actor: { type: 'human', id: 'demo-clinician', role: 'Cardiology registrar' },
    readBackValue: '1840',
    now: baseMs - 39 * MINUTE_MS,
  }).loop;
  troponin = closeLoop(troponin, {
    actor: { type: 'human', id: 'demo-clinician', role: 'Cardiology registrar' },
    now: baseMs - 38 * MINUTE_MS,
  }).loop;

  return [potassium, sodium, glucose, troponin];
}
