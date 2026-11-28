import type { CompareState as RunnerState } from "@/hooks/compareRunner";
import type { CompareResponse } from "@/router/compare";
import { agentById } from "@/agents/registry";
import { NONE_ID } from "@/agents/types";

export type CompareState = RunnerState<CompareResponse>;

function pickName(agentId: string | null): string {
  if (agentId === null) return "No pick";
  if (agentId === NONE_ID) return "No agent fits";
  return agentById(agentId)?.name ?? agentId;
}

function Side({
  title,
  detail,
  pick,
  latencyMs,
  note,
}: {
  title: string;
  detail: string;
  pick: string;
  latencyMs: number | null;
  note?: string;
}) {
  return (
    <div className="rounded-3xl border border-line p-5">
      <p className="text-sm font-medium">{title}</p>
      <p className="text-xs text-ink-soft">{detail}</p>
      <p className="mt-4 text-xl font-medium tracking-tight">{pick}</p>
      <p className="mt-1 text-3xl font-medium tracking-tight tabular-nums">
        {latencyMs === null ? "n/a" : `${latencyMs} ms`}
      </p>
      {note && <p className="mt-2 text-xs text-ink-soft">{note}</p>}
    </div>
  );
}

export function ComparePanel({ state }: { state: CompareState }) {
  if (state.status === "idle") return null;

  return (
    <div aria-live="polite" className="mx-auto mt-4 w-full max-w-xl text-left">
      {state.status === "running" && (
        <p className="text-sm text-ink-soft">
          Asking both. The general model reads every agent before it answers.
        </p>
      )}

      {state.status === "failed" && (
        <p className="text-sm">The comparison could not be run. Try again.</p>
      )}

      {state.status === "done" && (
        <p className="mb-2 text-sm text-ink-soft">
          Both were asked: &ldquo;{state.result.jev.query}&rdquo;
        </p>
      )}

      {state.status === "done" && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Side
            title="Decision model"
            detail={state.result.jev.decision.modelId ?? "keyword match"}
            pick={pickName(state.result.jev.decision.agentId)}
            latencyMs={
              state.result.jev.decision.source === "jev"
                ? state.result.jev.decision.latencyMs
                : null
            }
            note={
              state.result.jev.decision.source === "fallback"
                ? "Router unavailable. This is a keyword match, not a measurement."
                : undefined
            }
          />
          <Side
            title="General model with tools"
            detail={state.result.lab.modelId}
            pick={pickName(state.result.lab.agentId)}
            latencyMs={
              state.result.lab.failed ? null : state.result.lab.latencyMs
            }
            note={
              state.result.lab.failed ? "The model call failed." : undefined
            }
          />
        </div>
      )}
    </div>
  );
}
