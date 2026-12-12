// Pure formatting + refusal logic for the Dáhùn Rovo agent / MCP tools.
//
// The agent REPORTS open loops, owners and next escalations. It can
// never acknowledge: there is no acknowledge action in the manifest,
// the core refuses non-human actors, and this module gives the agent
// a deterministic refusal for acknowledgement requests instead of
// relying on prompt wording alone.

export const AGENT_SAFETY_LINE =
  'The agent reports. The human answers.';

const ACK_REQUEST_PATTERNS = [
  /\backnowledge\b/i,
  /\back\b.*\b(for me|on my behalf|it|this|that)\b/i,
  /\bclose\b.*\b(loop|result|ticket|issue)\b/i,
  /\bmark\b.*\b(answered|acknowledged|received|done|closed)\b/i,
  /\bread\s*back\b.*\b(for me|on my behalf)\b/i,
  /\bconfirm\b.*\b(receipt|received)\b.*\b(for me|on my behalf)\b/i,
];

/** True when a message asks the agent to acknowledge/close a loop. */
export function isAcknowledgementRequest(text) {
  if (typeof text !== 'string' || !text.trim()) return false;
  // Reporting questions about acknowledgement state are not requests.
  if (/^(which|what|who|when|how many|is|are|has|have)\b/i.test(text.trim())
      && !/\bfor me\b|\bon my behalf\b/i.test(text)) {
    return false;
  }
  return ACK_REQUEST_PATTERNS.some((pattern) => pattern.test(text));
}

/** Deterministic refusal for acknowledgement requests. */
export function acknowledgementRefusal(issueKey = null) {
  const target = issueKey ? ` ${issueKey}` : '';
  return {
    refused: true,
    message:
      `I can't acknowledge${target} for a clinician. A human must read ` +
      `back the result value in the Dáhùn issue panel. ${AGENT_SAFETY_LINE}`,
  };
}

function urgencyLabel(loop) {
  if (loop.breached || loop.urgency === 'breached') return 'BREACH';
  if (loop.urgency === 'near-breach') return 'near breach';
  return loop.status ?? 'waiting';
}

function nextEscalationText(loop) {
  if (!loop.nextEscalationOwner) return 'no further escalation';
  const mins = loop.minutesToNextEscalation;
  const when = mins === null || mins === undefined
    ? ''
    : ` in ${Math.round(mins)} min`;
  return `next: ${loop.nextEscalationOwner}${when}`;
}

/**
 * Format a summarizeLoops() summary as the agent's spoken/written
 * report: open loops longest-waiting first, owner + next escalation
 * for each, median acknowledgement time, and the safety line.
 */
export function formatOpenLoopsReport(summary) {
  const open = summary?.openLoops ?? [];
  const breaches = summary?.breachedCount ?? open.filter((l) => l.breached).length;
  const lines = [
    `${open.length} open loop${open.length === 1 ? '' : 's'} · ` +
      `${breaches} breach${breaches === 1 ? '' : 'es'}.`,
  ];
  for (const loop of open) {
    lines.push(
      `- ${loop.issueKey} · ${loop.analyte} ${loop.value} ${loop.unit} · ` +
        `${Math.round(loop.minutesWaiting)} min · ${urgencyLabel(loop)} · ` +
        `${loop.currentOwnerRole} owns it · ${nextEscalationText(loop)}.`,
    );
  }
  if (summary?.medianAckMinutes !== null
      && summary?.medianAckMinutes !== undefined) {
    lines.push(
      `Median acknowledgement: ${Math.round(summary.medianAckMinutes)} min.`,
    );
  }
  lines.push(AGENT_SAFETY_LINE);
  return lines.join('\n');
}

/** Format one loop status (get-loop-status shape) as agent text. */
export function formatLoopStatusReport(status) {
  if (!status?.found) {
    return `No Dáhùn loop for ${status?.issueKey ?? 'that issue key'}.`;
  }
  return [
    `${status.issueKey} · ${status.analyte} ${status.value} ${status.unit} · ` +
      `${Math.round(status.minutesWaiting)} min waiting · ` +
      `${status.breached ? 'BREACH' : status.status} · ` +
      `${status.currentOwnerRole} owns it · ${nextEscalationText(status)}.`,
    AGENT_SAFETY_LINE,
  ].join('\n');
}
