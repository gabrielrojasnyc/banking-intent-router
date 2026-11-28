import { generateText, jsonSchema } from "ai";
import { choiceCriteria } from "@/agents/registry";

export const DEFAULT_COMPARE_MODEL = "anthropic/claude-haiku-5-5";
const LAB_TIMEOUT_MS = 20_000;

export interface LabPick {
  /** Null when the model called no tool, called an unknown one, or failed. */
  agentId: string | null;
  latencyMs: number;
  modelId: string;
  failed: boolean;
}

interface LabTool {
  description: string;
  inputSchema: unknown;
}

/** The slice of `generateText` this module depends on, so tests can stand in for it. */
export type GenerateFn = (options: {
  model: string;
  system: string;
  prompt: string;
  tools: Record<string, LabTool>;
  toolChoice: "required";
  maxRetries: 0;
  abortSignal: AbortSignal;
}) => Promise<{
  toolCalls: Array<{ toolName: string }>;
  response: { modelId: string };
}>;

const SYSTEM_PROMPT =
  "You route bank customers. Call the one tool that matches what the customer needs. Call exactly one tool.";

const NO_INPUT = jsonSchema<Record<string, never>>({
  type: "object",
  properties: {},
});

function agentTools(): Record<string, LabTool> {
  const tools: Record<string, LabTool> = {};
  for (const [agentId, description] of Object.entries(choiceCriteria())) {
    tools[agentId] = { description, inputSchema: NO_INPUT };
  }
  return tools;
}

const sdkGenerate: GenerateFn = (options) =>
  generateText(options as Parameters<typeof generateText>[0]);

/** The comparison side: a general model given every agent as a tool, forced to call one. */
export async function labPick(
  query: string,
  deps: { generate?: GenerateFn } = {},
  signal?: AbortSignal,
): Promise<LabPick> {
  const generate = deps.generate ?? sdkGenerate;
  const model = process.env.COMPARE_MODEL || DEFAULT_COMPARE_MODEL;
  const timeout = AbortSignal.timeout(LAB_TIMEOUT_MS);
  const startedAt = performance.now();
  const elapsed = () => Math.round(performance.now() - startedAt);

  try {
    const result = await generate({
      model,
      system: SYSTEM_PROMPT,
      prompt: query,
      tools: agentTools(),
      toolChoice: "required",
      maxRetries: 0,
      abortSignal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });

    const called = result.toolCalls[0]?.toolName;
    const agentId =
      called !== undefined && called in choiceCriteria() ? called : null;
    return {
      agentId,
      latencyMs: elapsed(),
      modelId: result.response.modelId,
      failed: false,
    };
  } catch (error) {
    console.error("Comparison model call failed:", error);
    return {
      agentId: null,
      latencyMs: elapsed(),
      modelId: model,
      failed: true,
    };
  }
}
