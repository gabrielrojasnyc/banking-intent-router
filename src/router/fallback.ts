import { AGENTS } from "@/agents/registry";
import { NONE_ID } from "@/agents/types";
import type { Decision } from "./types";

const STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "the",
  "my",
  "i",
  "me",
  "to",
  "of",
  "for",
  "in",
  "on",
  "is",
  "it",
  "do",
  "how",
  "can",
  "want",
  "need",
  "please",
  "with",
  "from",
  "at",
  "or",
  "that",
  "this",
]);

const NAME_WEIGHT = 2;
const DESCRIPTION_WEIGHT = 1;

function words(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 0 && !STOP_WORDS.has(word));
}

const indexedAgents = AGENTS.map((agent) => ({
  id: agent.id,
  nameWords: new Set(words(agent.name)),
  descriptionWords: new Set(words(agent.description)),
}));

/** Local stand-in for the router when the model call fails. A guess, not a decision. */
export function keywordDecision(query: string): Decision {
  const startedAt = performance.now();
  const queryWords = words(query);

  const scores: Record<string, number> = {};
  let total = 0;

  for (const agent of indexedAgents) {
    let score = 0;
    for (const word of queryWords) {
      if (agent.nameWords.has(word)) score += NAME_WEIGHT;
      if (agent.descriptionWords.has(word)) score += DESCRIPTION_WEIGHT;
    }
    if (score > 0) {
      scores[agent.id] = score;
      total += score;
    }
  }

  const probabilities: Record<string, number> = {};
  let agentId = NONE_ID;
  let confidence = 0;

  for (const [id, score] of Object.entries(scores)) {
    const probability = score / total;
    probabilities[id] = probability;
    if (probability > confidence) {
      agentId = id;
      confidence = probability;
    }
  }

  if (agentId === NONE_ID) {
    probabilities[NONE_ID] = 1;
    confidence = 1;
  }

  return {
    agentId,
    confidence,
    probabilities,
    needsHuman: 0,
    latencyMs: Math.round(performance.now() - startedAt),
    source: "fallback",
    modelId: null,
  };
}
