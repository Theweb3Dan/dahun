// Phase 6 tests: guarded clinician notifications + Confluence SOP
// search, with mocked Jira/Confluence clients. No Atlassian account
// needed; live behaviour stays on the morning checklist.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildNotificationAdf, notifyLoopEvent } from '../src/notify.js';
import { buildSopCql, escapeCqlTerm, findSopPages } from '../src/confluence.js';
import { NOTIFICATIONS_ENABLED, ROLE_ACCOUNT_IDS } from '../src/config.js';

const loop = {
  id: 'loop-lab-1042',
  issueKey: 'LAB-1042',
  analyte: 'Potassium',
  value: '6.8',
  unit: 'mmol/L',
  escalationLevel: 1,
  currentOwnerRole: 'Duty consultant',
};

function mockDeps() {
  const calls = { comments: [], watchers: [] };
  return {
    calls,
    postComment: async (issueKey, adf) => calls.comments.push({ issueKey, adf }),
    addWatcher: async (issueKey, accountId) => calls.watchers.push({ issueKey, accountId }),
  };
}

test('notifications ship OFF with no invented account mappings', () => {
  assert.equal(NOTIFICATIONS_ENABLED, false);
  assert.deepEqual(ROLE_ACCOUNT_IDS, {});
});

test('flag off: no Jira write is attempted', async () => {
  const deps = mockDeps();
  const res = await notifyLoopEvent(loop, 'escalated', deps, {
    enabled: false,
    roleAccountIds: { 'Duty consultant': 'acct-1' },
  });
  assert.equal(res.sent, false);
  assert.equal(res.reason, 'notifications-disabled');
  assert.equal(deps.calls.comments.length, 0);
  assert.equal(deps.calls.watchers.length, 0);
});

test('enabled but role unmapped: skips, never invents a user', async () => {
  const deps = mockDeps();
  const res = await notifyLoopEvent(loop, 'escalated', deps, {
    enabled: true,
    roleAccountIds: {},
  });
  assert.equal(res.sent, false);
  assert.equal(res.reason, 'no-account-mapping');
  assert.equal(deps.calls.comments.length, 0);
});

test('enabled + mapped: comment mentions clinician, watcher added', async () => {
  const deps = mockDeps();
  const res = await notifyLoopEvent(loop, 'escalated', deps, {
    enabled: true,
    roleAccountIds: { 'Duty consultant': 'acct-1' },
  });
  assert.equal(res.sent, true);
  assert.equal(deps.calls.comments.length, 1);
  assert.equal(deps.calls.comments[0].issueKey, 'LAB-1042');
  const adf = deps.calls.comments[0].adf;
  assert.equal(adf.type, 'doc');
  const mention = adf.content[0].content[0];
  assert.equal(mention.type, 'mention');
  assert.equal(mention.attrs.id, 'acct-1');
  assert.match(JSON.stringify(adf), /still unacknowledged/);
  assert.match(JSON.stringify(adf), /Only a human can close this loop/);
  assert.deepEqual(deps.calls.watchers, [{ issueKey: 'LAB-1042', accountId: 'acct-1' }]);
});

test('acknowledgement notification wording', () => {
  const adf = buildNotificationAdf(loop, 'acknowledged', 'acct-1');
  assert.match(JSON.stringify(adf), /acknowledged by a clinician with read-back/);
});

test('Jira failure is captured, never thrown into loop logic', async () => {
  const deps = {
    postComment: async () => { throw new Error('HTTP 403'); },
    addWatcher: async () => { throw new Error('HTTP 400'); },
  };
  const res = await notifyLoopEvent(loop, 'escalated', deps, {
    enabled: true,
    roleAccountIds: { 'Duty consultant': 'acct-1' },
  });
  assert.equal(res.sent, false);
  assert.equal(res.errors.length, 2);
});

test('CQL: analyte escaped, space scoping optional', () => {
  assert.equal(escapeCqlTerm('a"b\\c'), 'a\\"b\\\\c');
  const cql = buildSopCql('Potassium', 'LAB');
  assert.match(cql, /type = page/);
  assert.match(cql, /title ~ "Potassium"/);
  assert.match(cql, /space = "LAB"/);
  assert.throws(() => buildSopCql('  '), /requires an analyte/);
});

test('SOP search maps results to title + URL, caps limit', async () => {
  let seenCql;
  const deps = {
    searchConfluence: async (cql, limit) => {
      seenCql = cql;
      assert.equal(limit, 5);
      return {
        _links: { base: 'https://example.atlassian.net/wiki' },
        results: [
          { content: { id: '1001', title: 'Critical potassium SOP', _links: { webui: '/spaces/LAB/pages/1001' } } },
          { id: '1002', title: 'Potassium critical result procedure', _links: { webui: '/spaces/LAB/pages/1002' } },
          { content: { id: '1003' } },
        ],
      };
    },
  };
  const res = await findSopPages('Potassium', deps);
  assert.equal(res.ok, true);
  assert.match(seenCql, /Potassium/);
  assert.equal(res.results.length, 2, 'title-less result dropped');
  assert.equal(res.results[0].url, 'https://example.atlassian.net/wiki/spaces/LAB/pages/1001');
});

test('SOP search failure and empty results are honest, not fatal', async () => {
  const failing = { searchConfluence: async () => { throw new Error('HTTP 401'); } };
  const res = await findSopPages('Sodium', failing);
  assert.equal(res.ok, false);
  assert.deepEqual(res.results, []);
  const empty = { searchConfluence: async () => ({ results: [] }) };
  const res2 = await findSopPages('Sodium', empty);
  assert.equal(res2.ok, true);
  assert.deepEqual(res2.results, []);
});
