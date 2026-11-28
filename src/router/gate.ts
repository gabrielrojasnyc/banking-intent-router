import { NONE_ID } from "@/agents/types";
import type { Decision, RankedAgent, RouteOutcome, Thresholds } from "./types";

export const DEFAULT_THRESHOLDS: Thresholds = {
  confidence: 0.6,
  needsHuman: 0.7,
};

const DID_YOU_MEAN_COUNT = 3;

export function topProbabilities(
  decision: Decision,
  count: number,
): RankedAgent[] {
  return Object.entries(decision.probabilities)
    .map(([agentId, probability]) => ({ agentId, probability }))
    .sort((a, b) => b.probability - a.probability)
    .slice(0, count);
}

export function resolveOutcome(
  decision: Decision,
  thresholds: Thresholds = DEFAULT_THRESHOLDS,
): RouteOutcome {
  const offerHuman = decision.needsHuman >= thresholds.needsHuman;
  const isConfident = decision.confidence >= thresholds.confidence;
  const isTrusted = decision.source === "jev";

  if (isTrusted && isConfident) {
    if (decision.agentId === NONE_ID)
      return { kind: "no_agent", offerHuman: true };
    return { kind: "routed", agentId: decision.agentId, offerHuman };
  }

  const candidates = topProbabilities(decision, DID_YOU_MEAN_COUNT + 1)
    .filter((ranked) => ranked.agentId !== NONE_ID)
    .slice(0, DID_YOU_MEAN_COUNT)
    .map((ranked) => ranked.agentId);

  return { kind: "did_you_mean", candidates, offerHuman };
}
