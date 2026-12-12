// Dáhùn — Critical results, answered.
// One UI Kit resource serves both the issue panel and the project page;
// the view is chosen from the product context (moduleKey, falling back
// to whether an issue is in context). Live verification of moduleKey
// values is on the morning checklist — see NOTES.md.
//
// COLOUR TOKENS: working palette (Teddy's pick from Daniel's refs,
// 12 Dec 2026) lives in assets/brand-tokens.json: mist periwinkle
// #DCE6F7, deeper periwinkle #B9CBEF, ink #101828, royal blue #245BFF,
// white, critical red #E63946, warning amber #F59E0B, success green
// #0E7C66. UI Kit has no hex colours, so urgency states map to the
// nearest Atlassian semantic appearances in the tables below:
// waiting~royal/information, near-breach~amber/warning,
// breached~red/danger, answered~green/success.

import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Text,
  Heading,
  Strong,
  Button,
  Form,
  FormSection,
  FormFooter,
  Label,
  Textfield,
  Stack,
  Inline,
  Lozenge,
  Badge,
  SectionMessage,
  Link,
  Spinner,
  useForm,
  useProductContext,
} from '@forge/react';
import { invoke } from '@forge/bridge';

// Urgency -> Lozenge appearance (UI Kit semantic colours).
const URGENCY_APPEARANCE = {
  waiting: 'information',
  'near-breach': 'warning',
  breached: 'danger',
  answered: 'success',
};
const URGENCY_LABEL = {
  waiting: 'Waiting',
  'near-breach': 'Near breach',
  breached: 'BREACH',
  answered: 'Answered',
};
// Escalation level -> Lozenge appearance.
const ESCALATION_APPEARANCE = { 0: 'neutral', 1: 'warning', 2: 'danger' };

function UrgencyLozenge({ loop }) {
  const urgency = loop.urgency ?? (loop.breached ? 'breached' : 'waiting');
  return (
    <Lozenge appearance={URGENCY_APPEARANCE[urgency] ?? 'neutral'}>
      {URGENCY_LABEL[urgency] ?? urgency}
    </Lozenge>
  );
}

function EscalationLozenge({ loop }) {
  if (!loop.escalationLevel) return null;
  return (
    <Lozenge appearance={ESCALATION_APPEARANCE[loop.escalationLevel] ?? 'danger'}>
      {`Escalated L${loop.escalationLevel}`}
    </Lozenge>
  );
}

function statusLine(loop) {
  if (loop.status === 'acknowledged') return 'Acknowledged — loop answered.';
  if (loop.status === 'closed') return 'Closed.';
  if (loop.breached) return 'BREACH — unacknowledged past threshold.';
  if (loop.urgency === 'near-breach') return 'Near breach — acknowledgement due soon.';
  if (loop.escalationLevel > 0) return `Escalated (level ${loop.escalationLevel}).`;
  return 'Waiting for acknowledgement.';
}

function timelineLine(loop, event) {
  const mins = Math.round(((event.at - loop.createdAt) / 60000) * 10) / 10;
  return `+${mins} min · ${event.type}${event.detail ? ` — ${event.detail}` : ''}`;
}

const IssuePanel = () => {
  const [data, setData] = useState(null);
  const [message, setMessage] = useState(null); // { appearance, text }
  const { handleSubmit, register, getFieldId } = useForm();

  const refresh = () => {
    invoke('getIssueLoop')
      .then(setData)
      .catch(() =>
        setMessage({ appearance: 'error', text: 'Could not load the Dáhùn loop.' }),
      );
  };

  useEffect(() => {
    refresh();
    // Demo clock runs at 60x; poll so the waiting clock and escalation
    // state visibly advance during the demo.
    const timer = setInterval(refresh, 2000);
    return () => clearInterval(timer);
  }, []);

  if (!data) {
    return (
      <Stack space="space.100">
        <Spinner label="Loading Dáhùn" />
        {message ? <Text>{message.text}</Text> : null}
      </Stack>
    );
  }
  if (!data.loop) {
    return (
      <Stack space="space.100">
        <Heading as="h3">Dáhùn — Critical results, answered</Heading>
        <Text>
          No critical-result loop on this issue yet. When a critical result
          is raised here, its acknowledgement clock will appear in this panel.
        </Text>
      </Stack>
    );
  }
  const loop = data.loop;
  const isOpen = loop.status === 'open' || loop.status === 'notified';

  const onAcknowledge = async (formData) => {
    const result = await invoke('acknowledge', {
      loopId: loop.id,
      readBackValue: formData.readBackValue,
    });
    if (result.ok) {
      setMessage({
        appearance: 'success',
        text: 'Read-back matched. Loop acknowledged — answered.',
      });
    } else if (result.reason === 'readback-mismatch') {
      setMessage({
        appearance: 'warning',
        text: 'Read-back did not match the reported value. Loop stays open.',
      });
    } else {
      setMessage({ appearance: 'error', text: `Could not acknowledge: ${result.reason}` });
    }
    refresh();
  };

  const onClose = async () => {
    await invoke('closeLoop', { loopId: loop.id });
    setMessage({ appearance: 'success', text: 'Loop closed.' });
    refresh();
  };

  return (
    <Stack space="space.150">
      <Heading as="h3">Dáhùn — Critical results, answered</Heading>
      <Inline space="space.100" alignBlock="center">
        <Text>
          <Strong>
            {loop.analyte} {loop.value} {loop.unit}
          </Strong>{' '}
          (sample {loop.sampleId}, {loop.issueKey})
        </Text>
        <UrgencyLozenge loop={loop} />
        <EscalationLozenge loop={loop} />
      </Inline>
      <Text>{statusLine(loop)}</Text>
      <Stack space="space.050">
        <Text>
          Waiting: <Strong>{loop.minutesWaiting} min</Strong> · warn at{' '}
          {loop.policy.warnAfterMinutes} min · escalates at{' '}
          {loop.policy.escalateAfterMinutes} min · duty manager at{' '}
          {loop.policy.escalateAgainAfterMinutes} min
        </Text>
        {isOpen && loop.minutesToNextEscalation !== null ? (
          <Text>Next escalation in {loop.minutesToNextEscalation} min.</Text>
        ) : null}
        <Text>Responsible: {loop.responsibleRole}</Text>
        <Text>
          Currently with: <Strong>{loop.currentOwnerRole}</Strong>
        </Text>
        {loop.nextEscalationOwner ? (
          <Text>Next escalation: {loop.nextEscalationOwner}</Text>
        ) : null}
        {loop.sopUrl ? (
          <Text>
            Lab SOP: <Link href={loop.sopUrl} openNewTab>Confluence SOP</Link>
          </Text>
        ) : null}
      </Stack>
      {message ? (
        <SectionMessage appearance={message.appearance}>
          <Text>{message.text}</Text>
        </SectionMessage>
      ) : null}
      {isOpen ? (
        <Form onSubmit={handleSubmit(onAcknowledge)}>
          <FormSection>
            <Label labelFor={getFieldId('readBackValue')}>
              Read back the result value to acknowledge
            </Label>
            <Textfield {...register('readBackValue', { required: true })} />
          </FormSection>
          <FormFooter>
            <Button appearance="primary" type="submit">
              Acknowledge with read-back
            </Button>
          </FormFooter>
        </Form>
      ) : null}
      {loop.status === 'acknowledged' ? (
        <Button onClick={onClose}>Close loop</Button>
      ) : null}
      <Stack space="space.050">
        <Heading as="h4">Timeline</Heading>
        {loop.timeline.map((event, i) => (
          <Text key={`${event.type}-${event.at}-${i}`}>{timelineLine(loop, event)}</Text>
        ))}
      </Stack>
      <Text>
        Fictional demo data. Sample IDs only — no patient names. Dáhùn is an
        acknowledgement layer, not a LIMS or EHR. The agent reports; the
        human answers.
      </Text>
    </Stack>
  );
};

const ProjectPage = () => {
  const [summary, setSummary] = useState(null);
  const [auditText, setAuditText] = useState(null);

  const refresh = () => {
    invoke('getDashboard').then(setSummary).catch(() => {});
  };

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 2000);
    return () => clearInterval(timer);
  }, []);

  if (!summary) return <Spinner label="Loading Dáhùn open loops" />;

  return (
    <Stack space="space.150">
      <Heading as="h2">Dáhùn — Critical results, answered</Heading>
      <Inline space="space.200" alignBlock="center">
        <Text>
          Open loops <Badge>{summary.openCount}</Badge>
        </Text>
        <Text>
          Breaches <Badge>{summary.breachedCount}</Badge>
        </Text>
        <Text>
          Median acknowledgement:{' '}
          <Strong>
            {summary.medianAckMinutes === null
              ? 'no acknowledgements yet'
              : `${summary.medianAckMinutes} min`}
          </Strong>
        </Text>
      </Inline>
      <SectionMessage appearance="information">
        <Text>
          Fictional demo data on an accelerated 60x demo clock (1 real second
          = 1 simulated minute). Sample IDs only — no patient names.
        </Text>
      </SectionMessage>
      {summary.openLoops.length === 0 ? (
        <SectionMessage appearance="success">
          <Text>Every critical result has been answered. No open loops.</Text>
        </SectionMessage>
      ) : (
        <Stack space="space.100">
          <Heading as="h3">Open loops — longest waiting first</Heading>
          {summary.openLoops.map((loop) => (
            <Stack key={loop.id} space="space.050">
              <Inline space="space.100" alignBlock="center">
                <Text>
                  <Strong>
                    {loop.issueKey} — {loop.analyte} {loop.value} {loop.unit}
                  </Strong>
                </Text>
                <UrgencyLozenge loop={loop} />
                <EscalationLozenge loop={loop} />
              </Inline>
              <Text>
                Waiting {loop.minutesWaiting} min · with {loop.currentOwnerRole}
                {loop.nextEscalationOwner
                  ? ` · next escalation: ${loop.nextEscalationOwner}` +
                    (loop.minutesToNextEscalation !== null
                      ? ` in ${loop.minutesToNextEscalation} min`
                      : '')
                  : ' · no further escalation'}
                {loop.sopUrl ? (
                  <>
                    {' · '}
                    <Link href={loop.sopUrl} openNewTab>
                      SOP
                    </Link>
                  </>
                ) : null}
              </Text>
            </Stack>
          ))}
        </Stack>
      )}
      <Inline space="space.100">
        <Button
          onClick={async () => {
            setAuditText(null);
            setSummary(await invoke('resetDemo'));
          }}
        >
          Reset fictional demo data
        </Button>
        <Button
          onClick={async () => {
            const audit = await invoke('getAuditExport');
            setAuditText(audit.text);
          }}
        >
          Show audit export
        </Button>
      </Inline>
      {auditText ? (
        <Stack space="space.050">
          <Heading as="h3">Audit export</Heading>
          {auditText.split('\n').map((line, i) => (
            <Text key={i}>{line || ' '}</Text>
          ))}
        </Stack>
      ) : null}
    </Stack>
  );
};

const App = () => {
  const context = useProductContext();
  if (!context) return <Spinner label="Loading Dáhùn" />;
  const isProjectPage =
    context.moduleKey === 'dahun-project-page' ||
    (!context.extension?.issue && Boolean(context.extension?.project));
  return isProjectPage ? <ProjectPage /> : <IssuePanel />;
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
