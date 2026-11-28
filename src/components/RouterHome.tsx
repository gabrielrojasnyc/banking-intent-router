"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AGENTS } from "@/agents/registry";
import { DOMAINS } from "@/agents/types";
import type { CompareResponse } from "@/app/api/compare/route";
import { useLiveRoute } from "@/hooks/useLiveRoute";
import { agentCardId } from "./AgentCard";
import { AgentRow } from "./AgentRow";
import { ComparePanel, type CompareState } from "./ComparePanel";
import { DecisionPanel, FIRST_CANDIDATE_ID } from "./DecisionPanel";
import { SearchBar } from "./SearchBar";

const AGENTS_BY_DOMAIN = DOMAINS.map((domain) => ({
  domain,
  agents: AGENTS.filter((agent) => agent.domain === domain),
}));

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

export function RouterHome() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [compareOn, setCompareOn] = useState(false);
  const [compare, setCompare] = useState<CompareState>({ status: "idle" });
  const routeState = useLiveRoute(query);

  const outcome = routeState.response?.outcome;
  const matchedAgentId = outcome?.kind === "routed" ? outcome.agentId : null;

  useEffect(() => {
    if (!matchedAgentId) return;
    document
      .getElementById(agentCardId(matchedAgentId))
      ?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "center",
      });
  }, [matchedAgentId]);

  const submitLabel = compareOn
    ? "Compare"
    : outcome?.kind === "did_you_mean"
      ? "Choose below"
      : "Open agent";

  function changeQuery(next: string): void {
    setQuery(next);
    setCompare({ status: "idle" });
  }

  async function runComparison(): Promise<void> {
    if (query.trim().length === 0) return;
    setCompare({ status: "running" });
    try {
      setCompare({ status: "done", result: await requestComparison(query) });
    } catch {
      setCompare({ status: "failed" });
    }
  }

  function submit(): void {
    if (compareOn) void runComparison();
    else if (matchedAgentId) router.push(`/agents/${matchedAgentId}`);
    // Unsure: the choice is the person's, so hand them the first candidate to confirm.
    else document.getElementById(FIRST_CANDIDATE_ID)?.focus();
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
          Say what you need in your own words. One of {AGENTS.length} agents
          picks it up while you type.
        </p>

        <div className="mt-9">
          <SearchBar
            query={query}
            onQueryChange={changeQuery}
            onSubmit={submit}
            submitLabel={submitLabel}
          />

          <label className="mx-auto mt-4 flex w-fit cursor-pointer items-center gap-2 text-sm text-ink-soft">
            <input
              type="checkbox"
              checked={compareOn}
              onChange={(event) => {
                setCompareOn(event.target.checked);
                setCompare({ status: "idle" });
              }}
              className="size-4 accent-ink"
            />
            Race it against a general model picking from the same agents
          </label>

          <DecisionPanel state={routeState} />
          <ComparePanel state={compare} />
        </div>
      </section>

      <div className="mt-10 space-y-12">
        {AGENTS_BY_DOMAIN.map(({ domain, agents }) => (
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
