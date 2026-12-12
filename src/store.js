// Storage + demo-clock adapter between the pure core logic and Forge KVS.
//
// Data model (KVS, scope storage:app):
//   dahun:loops        -> array of loop objects (demo scale; see NOTES.md)
//   dahun:demo-clock   -> { startRealMs, startSimulatedMs, speed }
//
// Escalation is evaluated on every read/write ("evaluate-on-read") and
// by a fiveMinute scheduledTrigger sweep (src/scheduled.js), so loops
// advance even when nobody has the panel open. Both paths call the
// same loadLoopsWithEscalation, so they can never disagree. Scheduled
// firing is unverified until first deploy — see NOTES.md.

import { kvs } from '@forge/kvs';
import { evaluateEscalation, createDemoClock } from './core/loops.js';
import { seedLoops } from './core/seed.js';

const LOOPS_KEY = 'dahun:loops';
const CLOCK_KEY = 'dahun:demo-clock';
export const DEMO_SPEED = 60; // 1 real second = 1 simulated minute

async function loadClockState() {
  const existing = await kvs.get(CLOCK_KEY);
  if (existing && Number.isFinite(existing.startRealMs)) return existing;
  const realNow = Date.now();
  const state = { startRealMs: realNow, startSimulatedMs: realNow, speed: DEMO_SPEED };
  await kvs.set(CLOCK_KEY, state);
  return state;
}

export async function simulatedNow() {
  const state = await loadClockState();
  return createDemoClock(state).now(Date.now());
}

export async function loadLoops() {
  const existing = await kvs.get(LOOPS_KEY);
  if (Array.isArray(existing) && existing.length > 0) return existing;
  const now = await simulatedNow();
  const seeded = seedLoops(now);
  await kvs.set(LOOPS_KEY, seeded);
  return seeded;
}

export async function saveLoops(loops) {
  await kvs.set(LOOPS_KEY, loops);
}

/**
 * Load loops, apply any due escalations at simulated now, persist if
 * anything changed, and return { loops, now }.
 */
export async function loadLoopsWithEscalation() {
  const now = await simulatedNow();
  const loops = await loadLoops();
  let changed = false;
  const evaluated = loops.map((loop) => {
    const result = evaluateEscalation(loop, now);
    if (result.escalated) changed = true;
    return result.loop;
  });
  if (changed) await saveLoops(evaluated);
  return { loops: evaluated, now };
}

/** Reset the demo: fresh clock, fresh fictional seed data. */
export async function resetDemo() {
  const realNow = Date.now();
  await kvs.set(CLOCK_KEY, {
    startRealMs: realNow,
    startSimulatedMs: realNow,
    speed: DEMO_SPEED,
  });
  const seeded = seedLoops(realNow);
  await kvs.set(LOOPS_KEY, seeded);
  return { loops: seeded, now: realNow };
}
