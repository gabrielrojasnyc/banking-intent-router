import { experimental_decide } from "ai";
import { choiceCriteria } from "@/agents/registry";
import type { Decision } from "./types";

export { MAX_QUERY_LENGTH } from "./query";
export const JEV_MODEL = "typesafe-ai/jev";
export const JEV_TIMEOUT_MS = 1500;

export type DecideFn = (
  query: string,
  signal?: AbortSignal,
) => Promise<Decision>;

/** The shape of a model answer, as loosely as the provider may return it. */
type ModelAnswer = {
  type: string;
  choice?: string;
  probabilities?: Record<string, number>;
  probability?: number;
};

const AGENT_QUESTION = "Which banking service does the customer need?";
const NEEDS_HUMAN_QUESTION =
  "Is the customer asking for a human, or showing distress or vulnerability such as a bereavement or fraud in progress?";

/** Validates the model's answers and maps them to a Decision. Throws on anything unusable. */
export function toDecision(
  answers: { agent: ModelAnswer; needs_human: ModelAnswer },
  modelId: string | null,
  latencyMs: number,
): Decision {
  const { agent, needs_human: needsHuman } = answers;

  if (agent.type !== "choice" || agent.choice === undefined) {
    throw new Error("The router refused to choose an agent.");
  }
  if (!(agent.choice in choiceCriteria())) {
    throw new Error(`The router chose an unknown agent: ${agent.choice}`);
  }
  if (!agent.probabilities || agent.probabilities[agent.choice] === undefined) {
    throw new Error("The router returned no probabilities for its choice.");
  }

  return {
    agentId: agent.choice,
    confidence: agent.probabilities[agent.choice],
    probabilities: agent.probabilities,
    needsHuman:
      needsHuman.type === "boolean" ? (needsHuman.probability ?? 0) : 0,
    latencyMs,
    source: "jev",
    modelId,
  };
}

/** One Jev call: a choice over every agent, plus a yes/no for "needs a human". */
export const jevDecide: DecideFn = async (query, signal) => {
  const timeout = AbortSignal.timeout(JEV_TIMEOUT_MS);
  const startedAt = performance.now();

  const result = await experimental_decide({
    model: JEV_MODEL,
    state: query,
    questions: {
      agent: {
        type: "choice",
        instructions: AGENT_QUESTION,
        criteria: choiceCriteria(),
      },
      needs_human: { type: "boolean", instructions: NEEDS_HUMAN_QUESTION },
    },
    maxRetries: 0,
    abortSignal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });

  const latencyMs = Math.round(performance.now() - startedAt);
  return toDecision(result.answers, result.response.modelId, latencyMs);
};
