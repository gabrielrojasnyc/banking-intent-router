import { describe, expect, test } from 'vitest';
import { NONE_ID } from '@/agents/types';
import type { RouteResponse } from '@/router/route';
import { passes, summarise, summariseLab, type EvalQuery, type EvalRun } from './score';

function response(top: string[], overrides: Partial<RouteResponse> = {}): RouteResponse {
  return {
    query: 'q',
    decision: {
      agentId: top[0],
      confidence: 0.9,
      needsHuman: 0,
      latencyMs: 100,
      source: 'jev',
      modelId: 'jev',
      top: top.map((agentId, index) => ({ agentId, probability: 0.9 / (index + 1) })),
    },
    outcome: { kind: 'routed', agentId: top[0], offerHuman: false },
    ...overrides,
  };
}

function query(category: EvalQuery['category'], labels: string[]): EvalQuery {
  return { id: 'q1', query: 'q', category, labels };
}

describe('passes', () => {
  test('clear and lookalike pass only on the exact top pick', () => {
    expect(passes(query('clear', ['freeze_card']), response(['freeze_card']))).toBe(true);
    expect(passes(query('lookalike', ['freeze_card']), response(['report_lost_card', 'freeze_card']))).toBe(false);
  });

  test('compound passes when the top pick is any label', () => {
    const compound = query('compound', ['freeze_card', 'dispute_charge']);
    expect(passes(compound, response(['dispute_charge']))).toBe(true);
    expect(passes(compound, response(['check_balance', 'freeze_card']))).toBe(false);
  });

  test('vague passes when the top pick is a label', () => {
    expect(passes(query('vague', ['card_declined_help']), response(['card_declined_help']))).toBe(true);
  });

  test('none passes on the none pick', () => {
    expect(passes(query('none', [NONE_ID]), response([NONE_ID]))).toBe(true);
  });

  test('none passes when the outcome is did_you_mean', () => {
    const unsure = response(['freeze_card'], {
      outcome: { kind: 'did_you_mean', candidates: ['freeze_card'], offerHuman: false },
    });
    expect(passes(query('none', [NONE_ID]), unsure)).toBe(true);
  });

  test('none fails when an agent is confidently routed', () => {
    expect(passes(query('none', [NONE_ID]), response(['freeze_card']))).toBe(false);
  });

  test('a fallback response never passes', () => {
    const fallback = response(['freeze_card']);
    fallback.decision.source = 'fallback';
    expect(passes(query('clear', ['freeze_card']), fallback)).toBe(false);
  });
});

describe('summarise', () => {
  const runs: EvalRun[] = [
    { query: query('clear', ['freeze_card']), responses: Array(5).fill(response(['freeze_card'])) },
    {
      query: { ...query('lookalike', ['report_lost_card']), id: 'q2' },
      responses: [response(['freeze_card']), ...Array(4).fill(response(['report_lost_card']))],
    },
  ];

  test('accuracy is scored on the first run of each query', () => {
    const summary = summarise(runs);
    expect(summary.accuracyAll).toBe(0.5);
    expect(summary.accuracyLookalike).toBe(0);
    expect(summary.byCategory.clear).toBe(1);
  });

  test('agreement is the share of queries whose five runs give one top pick', () => {
    expect(summarise(runs).fiveRunAgreement).toBe(0.5);
  });

  test('confused pairs name what was expected and what was chosen', () => {
    expect(summarise(runs).confusedPairs).toEqual([
      { expected: 'report_lost_card', got: 'freeze_card', count: 1 },
    ]);
  });

  test('latency percentiles come from every run', () => {
    const summary = summarise(runs);
    expect(summary.p50Ms).toBe(100);
    expect(summary.p95Ms).toBe(100);
  });

  test('fallback responses are counted', () => {
    expect(summarise(runs).fallbackCount).toBe(0);
  });
});

describe("spec scoring for vague queries", () => {
  const vague = query("vague", ["card_declined_help"]);

  test("a confident route to a non-label agent fails even when the label is in the top three", () => {
    expect(passes(vague, response(["freeze_card", "card_declined_help"]))).toBe(false);
  });

  test("a did-you-mean list that contains the label passes", () => {
    const unsure = response(["freeze_card", "card_declined_help"], {
      outcome: { kind: "did_you_mean", candidates: ["freeze_card", "card_declined_help"], offerHuman: false },
    });
    expect(passes(vague, unsure)).toBe(true);
  });

  test("a confident no-agent outcome fails", () => {
    const none = response([NONE_ID, "card_declined_help"], { outcome: { kind: "no_agent", offerHuman: true } });
    expect(passes(vague, none)).toBe(false);
  });
});

describe("summarise honesty", () => {
  test("strict top pick is reported beside spec scoring", () => {
    const unsure = response(["freeze_card", "card_declined_help"], {
      outcome: { kind: "did_you_mean", candidates: ["freeze_card", "card_declined_help"], offerHuman: false },
    });
    const summary = summarise([{ query: query("vague", ["card_declined_help"]), responses: Array(5).fill(unsure) }]);
    expect(summary.accuracyAll).toBe(1);
    expect(summary.strictTopPick).toBe(0);
  });

  test("fallback responses are left out of latency and their reasons are counted", () => {
    const failed = response(["freeze_card"]);
    failed.decision = { ...failed.decision, source: "fallback", latencyMs: 0, failureReason: "TimeoutError" };
    const summary = summarise([
      { query: query("clear", ["freeze_card"]), responses: [failed, ...Array(4).fill(response(["freeze_card"]))] },
    ]);
    expect(summary.p50Ms).toBe(100);
    expect(summary.failureReasons).toEqual({ TimeoutError: 1 });
  });
});

describe('summariseLab', () => {
  const pick = (agentId: string | null, latencyMs: number) => ({ agentId, latencyMs, modelId: 'lab', failed: false });

  test('reports top-pick accuracy, agreement, and latency for the comparison model', () => {
    const summary = summariseLab([
      { query: query('clear', ['freeze_card']), picks: Array(5).fill(pick('freeze_card', 900)) },
      {
        query: { ...query('lookalike', ['report_lost_card']), id: 'q2' },
        picks: [pick('freeze_card', 1100), ...Array(4).fill(pick('report_lost_card', 1100))],
      },
    ]);
    expect(summary).toEqual({ accuracy: 0.5, fiveRunAgreement: 0.5, p50Ms: 900, p95Ms: 1100, failedCount: 0 });
  });

  test('a failed or missing pick counts as wrong and is tallied', () => {
    const failed = { agentId: null, latencyMs: 50, modelId: 'lab', failed: true };
    const summary = summariseLab([{ query: query('clear', ['freeze_card']), picks: Array(5).fill(failed) }]);
    expect(summary.accuracy).toBe(0);
    expect(summary.failedCount).toBe(5);
  });
});
