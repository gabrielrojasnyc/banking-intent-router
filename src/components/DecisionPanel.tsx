import Link from "next/link";
import { agentById } from "@/agents/registry";
import { NONE_ID } from "@/agents/types";
import type { LiveRouteState } from "@/hooks/liveRouter";
import type { RouteResponse } from "@/router/route";
import type { RankedAgent } from "@/router/types";

/** The first "did you mean" choice, so the search form can move focus to it. */
export const FIRST_CANDIDATE_ID = "first-candidate";

function agentName(agentId: string): string {
  if (agentId === NONE_ID) return "No agent fits";
  return agentById(agentId)?.name ?? agentId;
}

function percent(probability: number): string {
  return `${Math.round(probability * 100)}%`;
}

function TalkToPerson() {
  return (
    <Link
      href="/agents/speak_to_human"
      className="text-sm font-medium underline underline-offset-4"
    >
      Talk to a person
    </Link>
  );
}

function Readout({ response }: { response: RouteResponse }) {
  const { latencyMs, source } = response.decision;

  if (source === "fallback") {
    return (
      <p className="w-fit shrink-0 rounded-full bg-signal/25 px-2.5 py-1 text-xs font-medium whitespace-nowrap">
        Keyword match, router unavailable
      </p>
    );
  }

  return (
    <p className="shrink-0 text-sm text-ink-soft tabular-nums whitespace-nowrap">
      {latencyMs} ms
    </p>
  );
}

function ProbabilityBars({ ranked }: { ranked: RankedAgent[] }) {
  return (
    <ul className="mt-4 space-y-1.5">
      {ranked.map(({ agentId, probability }) => (
        <li
          key={agentId}
          className="grid grid-cols-[1fr_7rem_2.75rem] items-center gap-3 text-sm text-ink-soft"
        >
          <span className="truncate">{agentName(agentId)}</span>
          <span
            aria-hidden
            className="h-1.5 overflow-hidden rounded-full bg-mist"
          >
            <span
              className="block h-full rounded-full bg-ink/40"
              style={{ width: percent(probability) }}
            />
          </span>
          <span className="text-right tabular-nums">
            {percent(probability)}
          </span>
        </li>
      ))}
    </ul>
  );
}

function Outcome({ response }: { response: RouteResponse }) {
  const { outcome, decision } = response;

  if (outcome.kind === "routed") {
    // Runners-up that round to 0% say nothing, so they are left out.
    const runnersUp = decision.top.slice(1).filter((ranked) => ranked.probability >= 0.005);
    return (
      <>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm text-ink-soft">Sending you to</p>
            <Link
              href={`/agents/${outcome.agentId}`}
              className="text-2xl font-medium tracking-tight underline-offset-4 hover:underline"
            >
              {agentName(outcome.agentId)}
            </Link>
          </div>
          <div className="text-right">
            <p className="text-2xl font-medium tabular-nums">
              {percent(decision.confidence)}
            </p>
            <Readout response={response} />
          </div>
        </div>
        {runnersUp.length > 0 && <ProbabilityBars ranked={runnersUp} />}
        {outcome.offerHuman && (
          <p className="mt-4 text-sm">
            This sounds like something a person should hear. <TalkToPerson />
          </p>
        )}
      </>
    );
  }

  if (outcome.kind === "did_you_mean") {
    return (
      <>
        <div className="flex flex-wrap-reverse items-start justify-between gap-x-4 gap-y-2">
          <p className="text-lg font-medium tracking-tight">
            This could be more than one thing. Which did you mean?
          </p>
          <Readout response={response} />
        </div>
        <ul className="mt-3 flex flex-wrap gap-2">
          {outcome.candidates.map((agentId, index) => {
            const ranked = decision.top.find((entry) => entry.agentId === agentId);
            return (
              <li key={agentId}>
                <Link
                  id={index === 0 ? FIRST_CANDIDATE_ID : undefined}
                  href={`/agents/${agentId}`}
                  className="flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm font-medium hover:bg-mist"
                >
                  {agentName(agentId)}
                  {ranked && (
                    <span className="font-normal text-ink-soft tabular-nums">{percent(ranked.probability)}</span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
        {outcome.candidates.length === 0 && (
          <p className="mt-2 text-sm text-ink-soft">
            Try saying it another way.
          </p>
        )}
        {outcome.offerHuman && (
          <p className="mt-4 text-sm">
            <TalkToPerson />
          </p>
        )}
      </>
    );
  }

  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <p className="text-lg font-medium tracking-tight">
          No agent handles that.
        </p>
        <p className="mt-1 text-sm text-ink-soft">
          Agents here cover cards, payments, loans, and the like.{" "}
          <TalkToPerson />
        </p>
      </div>
      <Readout response={response} />
    </div>
  );
}

export function DecisionPanel({ state }: { state: LiveRouteState }) {
  const { response, pending, failed } = state;
  const isResting = !response && !pending && !failed;

  return (
    <div
      aria-live="polite"
      className="mx-auto mt-5 min-h-28 w-full max-w-xl text-left"
    >
      {!isResting && (
        <div
          className={`rounded-3xl border border-line p-5 transition-opacity ${pending ? "opacity-60" : ""}`}
        >
          {failed && (
            <p className="text-sm">
              Routing could not be reached. Check your connection and keep
              typing.
            </p>
          )}
          {response && <Outcome response={response} />}
          {!response && !failed && (
            <p className="text-sm text-ink-soft">Finding the right agent</p>
          )}
        </div>
      )}
    </div>
  );
}
