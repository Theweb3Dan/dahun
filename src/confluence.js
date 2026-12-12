// Confluence SOP search for Dáhùn (read-only).
//
// Finds the standard-operating-procedure page for an analyte so the
// clinician who must answer can open the right protocol in one click.
// Search only: this module never creates, edits or deletes Confluence
// content, and it returns titles + URLs, never page bodies.
//
// The Confluence call is injected (`searchConfluence(cql, limit)`)
// so this module is unit-testable with mocks; src/forge-clients.js is
// the only place that talks to @forge/api. Endpoint and scope are from
// official Atlassian docs (see NOTES.md, "Phase 6"):
//   GET /wiki/rest/api/search?cql=...   scope: search:confluence

/** Escape a term for safe embedding in a quoted CQL string. */
export function escapeCqlTerm(term) {
  return String(term ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .trim();
}

/**
 * Build the CQL query for an analyte's SOP page.
 * Title match first (SOP pages are titled for their analyte), body
 * match as fallback, optionally scoped to one space.
 */
export function buildSopCql(analyte, spaceKey = null) {
  const term = escapeCqlTerm(analyte);
  if (!term) throw new Error('buildSopCql requires an analyte');
  const clauses = [
    'type = page',
    `(title ~ "${term}" OR text ~ "${term}")`,
    '(title ~ "SOP" OR title ~ "critical" OR text ~ "critical result")',
  ];
  if (spaceKey) clauses.push(`space = "${escapeCqlTerm(spaceKey)}"`);
  return clauses.join(' AND ');
}

/** Map one raw search result (either API shape) to {id,title,url}. */
export function mapSearchResult(result, baseUrl) {
  const content = result?.content ?? result;
  const title = content?.title ?? result?.title ?? null;
  if (!title) return null;
  const webui = content?._links?.webui ?? result?._links?.webui ?? null;
  const base = baseUrl ?? result?._links?.base ?? content?._links?.base ?? null;
  const url = webui ? (base && !webui.startsWith('http') ? `${base}${webui}` : webui) : null;
  return { id: content?.id ?? null, title, url };
}

/**
 * Search for SOP pages for an analyte. Returns
 * { ok, analyte, cql, results: [{id,title,url}] } and never throws:
 * a failed search is reported, not fatal to the loop workflow.
 */
export async function findSopPages(analyte, deps, options = {}) {
  const limit = Math.min(Math.max(options.limit ?? 5, 1), 25);
  let cql;
  try {
    cql = buildSopCql(analyte, options.spaceKey ?? null);
  } catch (err) {
    return { ok: false, analyte, reason: err.message, results: [] };
  }
  try {
    const body = await deps.searchConfluence(cql, limit);
    const raw = Array.isArray(body?.results) ? body.results : [];
    const results = raw
      .map((r) => mapSearchResult(r, body?._links?.base))
      .filter(Boolean)
      .slice(0, limit);
    return { ok: true, analyte, cql, results };
  } catch (err) {
    return { ok: false, analyte, cql, reason: err?.message ?? String(err), results: [] };
  }
}
