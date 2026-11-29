"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { NONE_ID, type AgentCardInfo, type Domain } from "@/agents/types";
import { createCompareRunner, type CompareState } from "@/hooks/compareRunner";
import { RESTING_STATE } from "@/hooks/liveRouter";
import { useLiveRoute } from "@/hooks/useLiveRoute";
import type { CompareResponse } from "@/router/compare";
import { normaliseQuery } from "@/router/query";
import type { RouteResponse } from "@/router/route";
import { AgentCard, agentCardId } from "./AgentCard";
import { AgentRow } from "./AgentRow";
import { observeCardEntrances } from "./cardEntrance";
import { ComparePanel } from "./ComparePanel";
import { DecisionPanel, FIRST_CANDIDATE_ID } from "./DecisionPanel";
import { centreCardInRow } from "./rowScroll";
import { SearchBar } from "./SearchBar";

const HUMAN_AGENT_PATH = "/agents/speak_to_human";

async function requestComparison(query: string): Promise<CompareResponse> {
  const response = await fetch("/api/compare", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query }),
  });
  if (!response.ok || response.status === 204) {
    throw new Error(`Comparison failed with status ${response.status}`);
  }
  return (await response.json()) as CompareResponse;
}

function submitLabelFor(
  compareOn: boolean,
  response: RouteResponse | null,
): string {
  if (compareOn) return "Compare";
  switch (response?.outcome.kind) {
    case "routed":
      return "Open agent";
    case "did_you_mean":
      return "Choose below";
    case "no_agent":
      return "Talk to a person";
    default:
      return "Find agent";
  }
}

export function RouterHome({ groups }: { groups: { domain: Domain; agents: AgentCardInfo[] }[] }) {
  const router = useRouter();
  const cardsById = useMemo(
    () => new Map(groups.flatMap(group => group.agents).map(agent => [agent.id, agent])),
    [groups],
  );

  function agentName(id: string | null): string {
    if (id === null) return "No pick";
    if (id === NONE_ID) return "No agent fits";
    return cardsById.get(id)?.name ?? id;
  }

  const [query, setQuery] = useState("");
  const [compareOn, setCompareOn] = useState(false);
  const [compare, setCompare] = useState<CompareState<CompareResponse>>({
    status: "idle",
  });
  const { state: routeState, flush } = useLiveRoute(query);

  const compareRunner = useMemo(
    () =>
      createCompareRunner({ request: requestComparison, onChange: setCompare }),
    [],
  );

  // An answer only counts while it is the answer to what is in the box.
  const isCurrent = routeState.response?.query === normaliseQuery(query);
  const currentResponse = isCurrent ? routeState.response : null;
  const shownState =
    isCurrent || routeState.pending ? routeState : RESTING_STATE;

  const outcome = currentResponse?.outcome;
  const matchedAgentId = outcome?.kind === "routed" ? outcome.agentId : null;

  const matchedAgent = matchedAgentId ? cardsById.get(matchedAgentId) : undefined;

  useEffect(() => {
    if (!matchedAgentId) return;
    const card = document.getElementById(agentCardId(matchedAgentId));
    if (card) centreCardInRow(card);
  }, [matchedAgentId]);

  function changeQuery(next: string): void {
    setQuery(next);
    compareRunner.reset();
  }

  function act(response: RouteResponse | null): void {
    switch (response?.outcome.kind) {
      case "routed":
        router.push(`/agents/${response.outcome.agentId}`);
        break;
      case "no_agent":
        router.push(HUMAN_AGENT_PATH);
        break;
      case "did_you_mean":
        // Unsure: the choice is the person's, so hand them the first candidate to confirm.
        document.getElementById(FIRST_CANDIDATE_ID)?.focus();
        break;
    }
  }

  async function submit(): Promise<void> {
    if (compareOn) {
      compareRunner.run(query);
      return;
    }
    // Enter may arrive before the answer does. Wait for the answer to this query.
    act(currentResponse ?? (await flush()));
  }

  return (
    <main className="pb-24">
      <section className="mx-auto max-w-6xl px-6 pt-20 text-center sm:pt-28">
        <h1 className="text-5xl/[1.05] font-medium tracking-[-0.04em] sm:text-7xl/[1.02]">
          Banking,
          <br />
          by describing it.
        </h1>
        <p className="mx-auto mt-6 max-w-md text-base/7 text-ink-soft">
          Say what you need in your own words. One of {cardsById.size} agents
          picks it up while you type.
        </p>

        <div className="mt-9">
          <SearchBar
            query={query}
            onQueryChange={changeQuery}
            onSubmit={() => void submit()}
            submitLabel={submitLabelFor(compareOn, currentResponse)}
          />

          <label className="mx-auto mt-4 flex w-fit cursor-pointer items-center gap-2 text-sm text-ink-soft">
            <input
              type="checkbox"
              checked={compareOn}
              onChange={(event) => {
                setCompareOn(event.target.checked);
                compareRunner.reset();
              }}
              className="size-4 accent-ink"
            />
            Race it against a general model picking from the same agents
          </label>

          <DecisionPanel state={shownState} agentName={agentName} />

          {/* The comparison sits directly under the answer, above the card, so the two results read together. */}
          <ComparePanel state={compare} agentName={agentName} />

          {matchedAgent && (
            <div className="mt-5 flex justify-center text-left">
              <AgentCard key={matchedAgent.id} agent={matchedAgent} matched detached />
            </div>
          )}
        </div>
      </section>

      <div ref={observeCardEntrances} className="mt-10 space-y-12">
        {groups.map(({ domain, agents }) => (
          <AgentRow
            key={domain}
            domain={domain}
            agents={agents}
            matchedAgentId={matchedAgentId}
          />
        ))}
      </div>
    </main>
  );
}
