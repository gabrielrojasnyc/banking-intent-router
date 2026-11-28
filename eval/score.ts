import type { RouteResponse } from "@/router/route";

export const CATEGORIES = [
  "clear",
  "lookalike",
  "compound",
  "vague",
  "none",
] as const;
export type Category = (typeof CATEGORIES)[number];

export interface EvalQuery {
  id: string;
  query: string;
  category: Category;
  /** Every acceptable agent id. A `none` query uses the none option's id. */
  labels: string[];
}

export interface EvalRun {
  query: EvalQuery;
  /** One response per repeat, in order. The first is the scored one. */
  responses: RouteResponse[];
}

export interface Summary {
  /** Scored by the design's rules: top pick, except vague and none, which have their own. */
  accuracyAll: number;
  /** The top pick is a label, for every category. */
  strictTopPick: number;
  accuracyLookalike: number;
  byCategory: Record<Category, number | null>;
  fiveRunAgreement: number;
  p50Ms: number;
  p95Ms: number;
  confusedPairs: Array<{ expected: string; got: string; count: number }>;
  fallbackCount: number;
  failureReasons: Record<string, number>;
}


export function passes(query: EvalQuery, response: RouteResponse): boolean {
  if (response.decision.source === "fallback") return false;

  const pick = response.decision.agentId;

  switch (query.category) {
    case "clear":
    case "lookalike":
    case "compound":
      return query.labels.includes(pick);
    case "vague":
      // Right on its own, or unsure with the right agent among the choices shown.
      return (
        query.labels.includes(pick) ||
        (response.outcome.kind === "did_you_mean" &&
          response.outcome.candidates.some((candidate) => query.labels.includes(candidate)))
      );
    case "none":
      return (
        query.labels.includes(pick) || response.outcome.kind === "did_you_mean"
      );
  }
}

function share(count: number, total: number): number {
  return total === 0 ? 0 : count / total;
}

function percentile(sorted: number[], fraction: number): number {
  if (sorted.length === 0) return 0;
  const index = Math.min(
    sorted.length - 1,
    Math.ceil(sorted.length * fraction) - 1,
  );
  return sorted[Math.max(0, index)];
}

export function summarise(runs: EvalRun[]): Summary {
  const scored = runs.map((run) => ({
    run,
    passed: passes(run.query, run.responses[0]),
  }));

  const accuracyOf = (category?: Category): number | null => {
    const subset = category
      ? scored.filter((s) => s.run.query.category === category)
      : scored;
    if (subset.length === 0) return null;
    return share(subset.filter((s) => s.passed).length, subset.length);
  };

  const byCategory = Object.fromEntries(
    CATEGORIES.map((category) => [category, accuracyOf(category)]),
  ) as Record<Category, number | null>;

  const agreeing = runs.filter(
    (run) => new Set(run.responses.map((r) => r.decision.agentId)).size === 1,
  );

  const pairCounts = new Map<
    string,
    { expected: string; got: string; count: number }
  >();
  for (const { run, passed } of scored) {
    if (passed) continue;
    const expected = run.query.labels[0];
    const got = run.responses[0].decision.agentId;
    const key = `${expected}>${got}`;
    const pair = pairCounts.get(key) ?? { expected, got, count: 0 };
    pair.count += 1;
    pairCounts.set(key, pair);
  }

  const allResponses = runs.flatMap((run) => run.responses);
  // A fallback's time is the keyword match, not the router, so it is left out.
  const latencies = allResponses
    .filter((r) => r.decision.source === "jev")
    .map((r) => r.decision.latencyMs)
    .sort((a, b) => a - b);

  const failureReasons: Record<string, number> = {};
  for (const r of allResponses) {
    if (r.decision.source !== "fallback") continue;
    const reason = r.decision.failureReason ?? "unrecorded";
    failureReasons[reason] = (failureReasons[reason] ?? 0) + 1;
  }

  const strictlyRight = runs.filter((run) => {
    const first = run.responses[0].decision;
    return first.source === "jev" && run.query.labels.includes(first.agentId);
  });

  return {
    accuracyAll: accuracyOf() ?? 0,
    strictTopPick: share(strictlyRight.length, runs.length),
    accuracyLookalike: byCategory.lookalike ?? 0,
    byCategory,
    fiveRunAgreement: share(agreeing.length, runs.length),
    p50Ms: percentile(latencies, 0.5),
    p95Ms: percentile(latencies, 0.95),
    confusedPairs: [...pairCounts.values()].sort((a, b) => b.count - a.count),
    fallbackCount: allResponses.filter((r) => r.decision.source === "fallback")
      .length,
    failureReasons,
  };
}

export interface LabRun {
  query: EvalQuery;
  picks: Array<{ agentId: string | null; latencyMs: number; failed: boolean }>;
}

export interface LabSummary {
  accuracy: number;
  fiveRunAgreement: number;
  p50Ms: number;
  p95Ms: number;
  failedCount: number;
}

/** The comparison model has no gate or top list, so every category is scored on its top pick. */
export function summariseLab(runs: LabRun[]): LabSummary {
  const correct = runs.filter((run) => {
    const first = run.picks[0].agentId;
    return first !== null && run.query.labels.includes(first);
  });
  const agreeing = runs.filter((run) => new Set(run.picks.map((pick) => pick.agentId)).size === 1);
  const allPicks = runs.flatMap((run) => run.picks);
  const latencies = allPicks.map((pick) => pick.latencyMs).sort((a, b) => a - b);

  return {
    accuracy: share(correct.length, runs.length),
    fiveRunAgreement: share(agreeing.length, runs.length),
    p50Ms: percentile(latencies, 0.5),
    p95Ms: percentile(latencies, 0.95),
    failedCount: allPicks.filter((pick) => pick.failed).length,
  };
}
