import { describe, expect, test, vi } from "vitest";
import { AGENTS, choiceCriteria } from "@/agents/registry";
import { NONE_ID } from "@/agents/types";
import { labPick, type GenerateFn } from "./labPick";

function generateReturning(toolNames: string[]) {
  return vi.fn<GenerateFn>().mockResolvedValue({
    toolCalls: toolNames.map((toolName) => ({ toolName })),
    response: { modelId: "lab-model-1" },
  });
}

describe("labPick", () => {
  test("offers every agent and the none option as tools, with the router descriptions", async () => {
    const generate = generateReturning(["freeze_card"]);
    await labPick("freeze my card", { generate });

    const { tools, toolChoice, prompt } = generate.mock.calls[0][0];
    expect(Object.keys(tools)).toHaveLength(AGENTS.length + 1);
    expect(tools.freeze_card.description).toBe(choiceCriteria().freeze_card);
    expect(tools[NONE_ID]).toBeDefined();
    expect(toolChoice).toBe("required");
    expect(prompt).toBe("freeze my card");
  });

  test("the called tool name becomes the pick", async () => {
    const pick = await labPick("freeze my card", {
      generate: generateReturning(["freeze_card"]),
    });
    expect(pick.agentId).toBe("freeze_card");
    expect(pick.modelId).toBe("lab-model-1");
    expect(pick.latencyMs).toBeGreaterThanOrEqual(0);
  });

  test("no tool call yields a null pick, not an error", async () => {
    const pick = await labPick("hello", { generate: generateReturning([]) });
    expect(pick.agentId).toBeNull();
  });

  test("a tool name outside the registry yields a null pick", async () => {
    const pick = await labPick("hello", {
      generate: generateReturning(["make_coffee"]),
    });
    expect(pick.agentId).toBeNull();
  });

  test("a failed model call yields a null pick with the error noted", async () => {
    const generate = vi
      .fn<GenerateFn>()
      .mockRejectedValue(new Error("rate limited"));
    const pick = await labPick("freeze my card", { generate });
    expect(pick).toMatchObject({ agentId: null, failed: true });
  });
});
