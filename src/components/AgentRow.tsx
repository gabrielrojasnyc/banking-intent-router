import { DOMAIN_META } from "@/agents/domainMeta";
import type { AgentCardInfo, Domain } from "@/agents/types";
import { AgentCard } from "./AgentCard";

interface AgentRowProps {
  domain: Domain;
  agents: AgentCardInfo[];
  matchedAgentId: string | null;
}

export function AgentRow({ domain, agents, matchedAgentId }: AgentRowProps) {
  const { label } = DOMAIN_META[domain];

  return (
    <section id={`domain-${domain}`} aria-label={`${label} agents`}>
      <div className="mx-auto flex max-w-6xl items-baseline gap-3 px-6">
        <h2 className="text-2xl font-medium tracking-tight">{label}</h2>
        <span className="text-sm text-ink-soft">{agents.length} agents</span>
      </div>

      <div className="row-scroller mt-4 flex snap-x gap-4 overflow-x-auto px-[max(1.5rem,calc((100vw-72rem)/2+1.5rem))] py-3">
        {agents.map((agent) => (
          <AgentCard
            key={agent.id}
            agent={agent}
            matched={agent.id === matchedAgentId}
          />
        ))}
      </div>
    </section>
  );
}
