// Rovo agent + MCP action handlers for Dáhùn.
//
// SAFETY BY CONSTRUCTION: every action here is read-only (actionVerb GET
// in the manifest). There is no acknowledge/close action for an agent or
// MCP client to call — the capability does not exist, rather than being
// discouraged in a prompt. Acknowledgement lives only in the human
// issue-panel resolver, and the core logic refuses non-human actors.
//
// Input shape note: action handler payload shape is marked UNVERIFIED in
// NOTES.md until first live deploy, so inputs are read defensively.

import { summarizeLoops, elapsedMinutes, isBreached, nextEscalationOwner, minutesToNextEscalation } from './core/loops.js';
import { loadLoopsWithEscalation } from './store.js';
import { findSopPages } from './confluence.js';
import { forgeDeps } from './forge-clients.js';
import { SOP_SPACE_KEY } from './config.js';
import {
  AGENT_SAFETY_LINE,
  formatOpenLoopsReport,
  formatLoopStatusReport,
} from './core/agent.js';

function readInput(payload) {
  if (!payload || typeof payload !== 'object') return {};
  return payload.payload && typeof payload.payload === 'object' ? payload.payload : payload;
}

/** list-open-loops: which critical results are open, who owns escalation. */
export async function listOpenLoops(payload) {
  const { statusFilter } = readInput(payload);
  const { loops, now } = await loadLoopsWithEscalation();
  const summary = summarizeLoops(loops, now);
  // 'open' means every unacknowledged loop (statuses open + notified);
  // exact-status filtering only for other values.
  const openLoops =
    statusFilter && statusFilter !== 'all' && statusFilter !== 'open'
      ? summary.openLoops.filter((loop) => loop.status === statusFilter)
      : summary.openLoops;
  return {
    ...summary,
    openLoops,
    report: formatOpenLoopsReport({ ...summary, openLoops }),
    note: `Read-only report. ${AGENT_SAFETY_LINE} A human must read back the value in the Jira issue panel.`,
  };
}

/** get-loop-status: status of one loop by Jira issue key (e.g. LAB-1042). */
export async function getLoopStatus(payload) {
  const { issueKey } = readInput(payload);
  const { loops, now } = await loadLoopsWithEscalation();
  const loop = loops.find((candidate) => candidate.issueKey === issueKey);
  if (!loop) {
    return { found: false, issueKey: issueKey ?? null, message: 'No Dáhùn loop for that issue key.' };
  }
  const status = {
    found: true,
    issueKey: loop.issueKey,
    sampleId: loop.sampleId,
    analyte: loop.analyte,
    value: loop.value,
    unit: loop.unit,
    status: loop.status,
    minutesWaiting: Math.round(elapsedMinutes(loop, now) * 10) / 10,
    breached: isBreached(loop, now),
    escalationLevel: loop.escalationLevel,
    currentOwnerRole: loop.currentOwnerRole,
    nextEscalationOwner: nextEscalationOwner(loop),
    minutesToNextEscalation: minutesToNextEscalation(loop, now),
    note: `Read-only. ${AGENT_SAFETY_LINE} Acknowledgement requires a human read-back in the Jira issue panel.`,
  };
  status.report = formatLoopStatusReport(status);
  return status;
}

/** find-sop: read-only Confluence SOP search for an analyte. */
export async function findSop(payload) {
  const { analyte } = readInput(payload);
  if (!analyte) {
    return { ok: false, reason: 'analyte-required', results: [] };
  }
  const result = await findSopPages(analyte, forgeDeps, { spaceKey: SOP_SPACE_KEY });
  return {
    ...result,
    note: `Read-only SOP search. ${AGENT_SAFETY_LINE}`,
  };
}
