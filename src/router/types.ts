export interface Decision {
  agentId: string;
  /** Probability of the chosen option, 0 to 1. */
  confidence: number;
  /** Probability for every option the router was given. */
  probabilities: Record<string, number>;
  /** Probability that the customer needs a person, 0 to 1. */
  needsHuman: number;
  latencyMs: number;
  source: 'jev' | 'fallback';
  modelId: string | null;
  /** Why the model call failed, when this is a fallback. */
  failureReason?: string;
}

export interface Thresholds {
  confidence: number;
  needsHuman: number;
}

export interface RankedAgent {
  agentId: string;
  probability: number;
}

export type RouteOutcome =
  | { kind: 'routed'; agentId: string; offerHuman: boolean }
  | { kind: 'did_you_mean'; candidates: string[]; offerHuman: boolean }
  | { kind: 'no_agent'; offerHuman: true };
