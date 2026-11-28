import { describe, expect, test } from "vitest";
import { NONE_ID } from "@/agents/types";
import { keywordDecision } from "./fallback";

describe("keywordDecision", () => {
  test("matches on name and description words", () => {
    expect(keywordDecision("freeze my card").agentId).toBe("freeze_card");
  });

  test("probabilities sum to 1 across scored agents", () => {
    const { probabilities } = keywordDecision("mortgage rate");
    const total = Object.values(probabilities).reduce((sum, p) => sum + p, 0);
    expect(total).toBeCloseTo(1, 6);
  });

  test("confidence is the probability of the pick", () => {
    const decision = keywordDecision("mortgage rate");
    expect(decision.confidence).toBe(decision.probabilities[decision.agentId]);
  });

  test("no overlap at all picks none_of_these", () => {
    const decision = keywordDecision("zzzz qqqq");
    expect(decision.agentId).toBe(NONE_ID);
    expect(decision.probabilities).toEqual({ [NONE_ID]: 1 });
  });

  test("is marked as a fallback with no model and no human reading", () => {
    expect(keywordDecision("freeze my card")).toMatchObject({
      source: "fallback",
      modelId: null,
      needsHuman: 0,
    });
  });

  test("ignores case and punctuation", () => {
    expect(keywordDecision("FREEZE, my card!!").agentId).toBe("freeze_card");
  });
});
