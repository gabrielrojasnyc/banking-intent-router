"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AGENTS } from "@/agents/registry";
import { DOMAINS } from "@/agents/types";
import { useLiveRoute } from "@/hooks/useLiveRoute";
import { agentCardId } from "./AgentCard";
import { AgentRow } from "./AgentRow";
import { DecisionPanel } from "./DecisionPanel";
import { SearchBar } from "./SearchBar";

const AGENTS_BY_DOMAIN = DOMAINS.map((domain) => ({
  domain,
  agents: AGENTS.filter((agent) => agent.domain === domain),
}));

export function RouterHome() {
  const router = useRouter();
  const [query, setQuery] = useState("");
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
            onQueryChange={setQuery}
            onSubmit={() =>
              matchedAgentId && router.push(`/agents/${matchedAgentId}`)
            }
            submitLabel="Open agent"
          />
          <DecisionPanel state={routeState} />
        </div>
      </section>

      <div className="mt-6 space-y-12">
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
