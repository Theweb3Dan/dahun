// Scheduled escalation sweep for Dáhùn.
//
// Manifest: scheduledTrigger `evaluate-escalations`, interval
// fiveMinute (official scheduled-trigger module docs — see NOTES.md).
// The sweep loads loops, applies any due escalations and persists.
// It is idempotent (evaluateEscalation only advances a loop past its
// thresholds, and duplicate invocations are a documented possibility),
// and it can never acknowledge: escalation only changes who owns the
// next answer, never answers for them.
//
// Demo note: time here is the 60x demo clock, same as panel/dashboard
// reads, so the sweep and the UI always agree during the demo. In a
// production build the demo clock is replaced with real time.
// Live firing is UNVERIFIED until first deploy (NOTES.md).

import { loadLoopsWithEscalation } from './store.js';
import { isOpen, isBreached } from './core/loops.js';

export async function evaluateEscalations() {
  const { loops, now } = await loadLoopsWithEscalation();
  const open = loops.filter(isOpen);
  // Scheduled-trigger functions return an HTTP-style response; 204 is
  // the platform's success code (function-reference docs).
  return {
    statusCode: 204,
    body: JSON.stringify({
      evaluatedAt: now,
      openLoops: open.length,
      breachedLoops: open.filter((loop) => isBreached(loop, now)).length,
    }),
    headers: { 'Content-Type': ['application/json'] },
  };
}
