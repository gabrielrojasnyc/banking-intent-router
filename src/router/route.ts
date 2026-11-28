import { jevDecide, MAX_QUERY_LENGTH, type DecideFn } from "./decide";
import { keywordDecision } from "./fallback";
import { resolveOutcome, topProbabilities } from "./gate";
import type { Decision, RankedAgent, RouteOutcome } from "./types";

const TOP_COUNT = 5;

export interface RouteResponse {
  /** The query as sent to the router, after trimming and capping. */
  query: string;
  decision: Omit<Decision, "probabilities"> & { top: RankedAgent[] };
  outcome: RouteOutcome;
}

function summarise(decision: Decision): RouteResponse['decision'] {
  const { agentId, confidence, needsHuman, latencyMs, source, modelId } = decision;
  const top = topProbabilities(decision, TOP_COUNT);
  return { agentId, confidence, needsHuman, latencyMs, source, modelId, top };
}

function wasAborted(error: unknown, signal?: AbortSignal): boolean {
  return (
    signal?.aborted === true ||
    (error instanceof DOMException && error.name === "AbortError")
  );
}

/** Routes one query: the model first, keywords if the model fails, then the gate. */
export async function routeQuery(
  rawQuery: string,
  deps: { decide?: DecideFn } = {},
  signal?: AbortSignal,
): Promise<RouteResponse | null> {
  const query = rawQuery.trim().slice(0, MAX_QUERY_LENGTH);
  if (query.length === 0) return null;

  const decide = deps.decide ?? jevDecide;

  let decision: Decision;
  try {
    decision = await decide(query, signal);
  } catch (error) {
    if (wasAborted(error, signal)) throw error;
    console.error("Router call failed, using keyword fallback:", error);
    decision = keywordDecision(query);
  }

  return {
    query,
    decision: summarise(decision),
    outcome: resolveOutcome(decision),
  };
}
