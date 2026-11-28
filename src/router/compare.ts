import type { DecideFn } from "./decide";
import { labPick, type GenerateFn, type LabPick } from "./labPick";
import { normaliseQuery } from "./query";
import { routeQuery, type RouteResponse } from "./route";

export interface CompareResponse {
  jev: RouteResponse;
  lab: LabPick;
}

/**
 * Runs the decision model and a general model on the same query, side by side.
 * An empty query reaches neither, because the general model call costs money.
 */
export async function compareQuery(
  rawQuery: string,
  deps: { decide?: DecideFn; generate?: GenerateFn } = {},
  signal?: AbortSignal,
): Promise<CompareResponse | null> {
  const query = normaliseQuery(rawQuery);
  if (query.length === 0) return null;

  // Both sides start together so neither latency includes the other's wait.
  const [jev, lab] = await Promise.all([
    routeQuery(query, { decide: deps.decide }, signal),
    labPick(query, { generate: deps.generate }, signal),
  ]);
  if (jev === null) return null;

  return { jev, lab };
}
