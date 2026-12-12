// The only module that talks to @forge/api. Everything else receives
// these functions by injection, so core logic stays unit-testable.
//
// Patterns from official Atlassian Forge docs (NOTES.md, "Phase 6"):
// - Backend calls: api.asApp().requestJira / requestConfluence with
//   `route` tagged-template paths (query params are encoded by route).
// - Add comment: POST /rest/api/3/issue/{issueIdOrKey}/comment,
//   scope write:jira-work, body in Atlassian Document Format.
// - Add watcher: POST /rest/api/2/issue/{issueIdOrKey}/watchers,
//   scope write:jira-work, body is the bare JSON string account ID.
// - Confluence search: GET /wiki/rest/api/search?cql=...,
//   scope search:confluence.
//
// asApp (not asUser): notifications and SOP search must work from the
// scheduled sweep and Rovo actions, where there may be no interactive
// user. Consequence, documented honestly: SOP search returns only
// pages the app user can view, and comments are authored by the app.

import apiModule, { route as routeExport } from '@forge/api';

// Forge bundler CJS interop: defaults may arrive as namespace objects.
const api = apiModule?.default ?? apiModule;
const route = routeExport ?? apiModule?.route;

async function expectOk(response, what) {
  if (response.status < 200 || response.status >= 300) {
    const detail = await response.text().catch(() => '');
    throw new Error(`${what} failed: HTTP ${response.status} ${detail.slice(0, 200)}`);
  }
  return response;
}

export async function postComment(issueKey, adf) {
  const response = await api.asApp().requestJira(
    route`/rest/api/3/issue/${issueKey}/comment`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ body: adf }),
    },
  );
  await expectOk(response, 'Add comment');
  return response.json().catch(() => ({}));
}

export async function addWatcher(issueKey, accountId) {
  const response = await api.asApp().requestJira(
    route`/rest/api/2/issue/${issueKey}/watchers`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      // Watchers API takes the bare JSON string account ID.
      body: JSON.stringify(accountId),
    },
  );
  await expectOk(response, 'Add watcher');
  return {};
}

export async function searchConfluence(cql, limit) {
  const response = await api.asApp().requestConfluence(
    route`/wiki/rest/api/search?cql=${cql}&limit=${String(limit)}`,
    { headers: { Accept: 'application/json' } },
  );
  await expectOk(response, 'Confluence search');
  return response.json();
}

export const forgeDeps = { postComment, addWatcher, searchConfluence };
