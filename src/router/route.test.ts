import { describe, expect, test, vi } from "vitest";
import { NONE_ID } from "@/agents/types";
import { MAX_QUERY_LENGTH, toDecision, type DecideFn } from "./decide";
import { routeQuery } from "./route";
import type { Decision } from "./types";

const jevDecision: Decision = {
  agentId: "report_lost_card",
  confidence: 0.88,
  probabilities: {
    report_lost_card: 0.88,
    freeze_card: 0.06,
    card_fraud_report: 0.03,
    replace_damaged_card: 0.01,
    card_delivery_status: 0.01,
    [NONE_ID]: 0.01,
  },
  needsHuman: 0.05,
  latencyMs: 92,
  source: "jev",
  modelId: "jev-1.14.0",
};

describe("routeQuery", () => {
  test("an empty or whitespace query makes no call and returns null", async () => {
    const decide = vi.fn<DecideFn>();
    expect(await routeQuery("", { decide })).toBeNull();
    expect(await routeQuery("   \n ", { decide })).toBeNull();
    expect(decide).not.toHaveBeenCalled();
  });

  test("the query is trimmed and capped at 280 characters", async () => {
    const decide = vi.fn<DecideFn>().mockResolvedValue(jevDecision);
    const response = await routeQuery(`  ${"lost card ".repeat(100)}`, {
      decide,
    });
    const sent = decide.mock.calls[0][0];
    expect(sent.length).toBe(MAX_QUERY_LENGTH);
    expect(sent.startsWith("lost card")).toBe(true);
    expect(response?.query).toBe(sent);
  });

  test("returns the top five and the gate outcome, without the full distribution", async () => {
    const decide = vi.fn<DecideFn>().mockResolvedValue(jevDecision);
    const response = await routeQuery("I lost my card", { decide });
    expect(response?.decision.top).toHaveLength(5);
    expect(response?.decision.top[0]).toEqual({
      agentId: "report_lost_card",
      probability: 0.88,
    });
    expect(response?.decision).not.toHaveProperty("probabilities");
    expect(response?.outcome).toEqual({
      kind: "routed",
      agentId: "report_lost_card",
      offerHuman: false,
    });
  });

  test("a failed model call falls back to keywords and says so", async () => {
    const decide = vi
      .fn<DecideFn>()
      .mockRejectedValue(new Error("gateway down"));
    const response = await routeQuery("freeze my card", { decide });
    expect(response?.decision.source).toBe("fallback");
    expect(response?.outcome.kind).toBe("did_you_mean");
  });

  test("a fallback carries the reason the model call failed", async () => {
    const timeout = new DOMException("took too long", "TimeoutError");
    const decide = vi.fn<DecideFn>().mockRejectedValue(timeout);
    const response = await routeQuery("freeze my card", { decide });
    expect(response?.decision.failureReason).toBe("TimeoutError");
  });

  test("an aborted call is not swallowed by the fallback", async () => {
    const aborted = new DOMException("aborted", "AbortError");
    const decide = vi.fn<DecideFn>().mockRejectedValue(aborted);
    await expect(routeQuery("freeze my card", { decide })).rejects.toBe(
      aborted,
    );
  });
});

describe("toDecision", () => {
  const answers = {
    agent: {
      type: "choice",
      choice: "freeze_card",
      probabilities: { freeze_card: 0.7, unfreeze_card: 0.3 },
    },
    needs_human: { type: "boolean", probability: 0.2 },
  } as const;

  test("maps the model answers to a decision, with confidence as the top probability", () => {
    expect(toDecision(answers, "jev-1.14.0", 81)).toEqual({
      agentId: "freeze_card",
      confidence: 0.7,
      probabilities: { freeze_card: 0.7, unfreeze_card: 0.3 },
      needsHuman: 0.2,
      latencyMs: 81,
      source: "jev",
      modelId: "jev-1.14.0",
    });
  });

  test("an agent id outside the registry is a failure", () => {
    const unknown = {
      ...answers,
      agent: { ...answers.agent, choice: "make_coffee" },
    };
    expect(() => toDecision(unknown, null, 1)).toThrow(/unknown agent/i);
  });

  test("missing probabilities are a failure", () => {
    const bare = {
      ...answers,
      agent: { type: "choice", choice: "freeze_card" },
    };
    expect(() => toDecision(bare, null, 1)).toThrow(/probabilities/i);
  });

  test("a refusal is a failure", () => {
    const refused = { ...answers, agent: { type: "refusal" } };
    expect(() => toDecision(refused, null, 1)).toThrow(/refus/i);
  });
});
