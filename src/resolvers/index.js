// UI Kit resolvers for Dáhùn. The frontend invokes these via
// invoke() from @forge/bridge; all state changes go through the pure
// core logic so the safety invariants (human-only acknowledgement,
// deterministic read-back) hold regardless of what the UI sends.

import ResolverModule from '@forge/resolver';

// Forge bundler CJS interop: default may arrive as namespace object.
const Resolver = ResolverModule?.default ?? ResolverModule;
import {
  acknowledgeLoop,
  closeLoop,
  notifyLoop,
  summarizeLoops,
  elapsedMinutes,
  isBreached,
  nextEscalationOwner,
  urgencyState,
  minutesToNextEscalation,
  formatAuditText,
  exportLoopsAudit,
} from '../core/loops.js';
import { loadLoopsWithEscalation, saveLoops, resetDemo } from '../store.js';
import { notifyLoopEvent } from '../notify.js';
import { forgeDeps } from '../forge-clients.js';
import { NOTIFICATIONS_ENABLED, ROLE_ACCOUNT_IDS } from '../config.js';

const resolver = new Resolver();

function loopView(loop, now) {
  return {
    ...loop,
    minutesWaiting: Math.round(elapsedMinutes(loop, now) * 10) / 10,
    breached: isBreached(loop, now),
    urgency: urgencyState(loop, now),
    minutesToNextEscalation: minutesToNextEscalation(loop, now),
    nextEscalationOwner: nextEscalationOwner(loop),
  };
}

// Issue panel: the loop attached to the current issue. Demo data is
// seeded by issue key (LAB-1042 etc.); if the open issue has no loop,
// fall back to the longest-waiting open loop so the panel always shows
// the demo story instead of an empty state on a fresh dev site.
resolver.define('getIssueLoop', async ({ context }) => {
  const issueKey = context?.extension?.issue?.key ?? null;
  const { loops, now } = await loadLoopsWithEscalation();
  const match =
    loops.find((loop) => loop.issueKey === issueKey) ??
    loops.find((loop) => loop.issueKey === 'LAB-1042') ??
    loops[0];
  return { issueKey, now, loop: match ? loopView(match, now) : null };
});

// Human acknowledgement with read-back. The actor is always the signed-in
// human from the Forge context — the frontend cannot nominate an actor,
// and there is deliberately no agent-accessible equivalent of this.
resolver.define('acknowledge', async ({ payload, context }) => {
  const { loopId, readBackValue } = payload ?? {};
  const { loops, now } = await loadLoopsWithEscalation();
  const index = loops.findIndex((loop) => loop.id === loopId);
  if (index === -1) return { ok: false, reason: 'loop-not-found' };
  const result = acknowledgeLoop(loops[index], {
    actor: { type: 'human', id: context?.accountId ?? 'signed-in-user' },
    readBackValue,
    now,
  });
  loops[index] = result.loop;
  await saveLoops(loops);
  if (result.ok) {
    // Guarded: no-op while NOTIFICATIONS_ENABLED is false.
    await notifyLoopEvent(result.loop, 'acknowledged', forgeDeps, {
      enabled: NOTIFICATIONS_ENABLED,
      roleAccountIds: ROLE_ACCOUNT_IDS,
    });
  }
  return { ok: result.ok, reason: result.reason, loop: loopView(result.loop, now) };
});

resolver.define('closeLoop', async ({ payload, context }) => {
  const { loopId } = payload ?? {};
  const { loops, now } = await loadLoopsWithEscalation();
  const index = loops.findIndex((loop) => loop.id === loopId);
  if (index === -1) return { ok: false, reason: 'loop-not-found' };
  const result = closeLoop(loops[index], {
    actor: { type: 'human', id: context?.accountId ?? 'signed-in-user' },
    now,
  });
  loops[index] = result.loop;
  await saveLoops(loops);
  return { ok: result.ok, reason: result.reason, loop: loopView(result.loop, now) };
});

resolver.define('notifyLoop', async ({ payload }) => {
  const { loopId } = payload ?? {};
  const { loops, now } = await loadLoopsWithEscalation();
  const index = loops.findIndex((loop) => loop.id === loopId);
  if (index === -1) return { ok: false, reason: 'loop-not-found' };
  const result = notifyLoop(loops[index], now);
  loops[index] = result.loop;
  await saveLoops(loops);
  return { ok: result.ok, reason: result.reason, loop: loopView(result.loop, now) };
});

// Project page dashboard: open loops by minutes waiting + median ack.
resolver.define('getDashboard', async () => {
  const { loops, now } = await loadLoopsWithEscalation();
  return summarizeLoops(loops, now);
});

// Audit export (text + JSON) for the dashboard. Read-only reporting;
// includes timeline, read-back attempts, thresholds and SOP links.
resolver.define('getAuditExport', async () => {
  const { loops, now } = await loadLoopsWithEscalation();
  return { text: formatAuditText(loops, now), json: exportLoopsAudit(loops, now) };
});

resolver.define('resetDemo', async () => {
  const { loops, now } = await resetDemo();
  return summarizeLoops(loops, now);
});

export const handler = resolver.getDefinitions();
