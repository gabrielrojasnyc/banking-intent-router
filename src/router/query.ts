export const MAX_QUERY_LENGTH = 280;

/** The query as the router sees it: trimmed and capped. Safe to use on the client. */
export function normaliseQuery(rawQuery: string): string {
  return rawQuery.trim().slice(0, MAX_QUERY_LENGTH);
}
