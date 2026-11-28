import Link from "next/link";
import { DOMAIN_META } from "@/agents/domainMeta";
import type { Agent } from "@/agents/types";
import { AgentPhoto } from "./AgentPhoto";

export function agentCardId(agentId: string): string {
  return `agent-card-${agentId}`;
}

interface AgentCardProps {
  agent: Agent;
  matched: boolean;
  /** A copy shown outside its row. It carries no id, so the row's card stays the one that is scrolled to. */
  detached?: boolean;
}

export function AgentCard({ agent, matched, detached = false }: AgentCardProps) {
  const { label, color } = DOMAIN_META[agent.domain];

  return (
    <article
      id={detached ? undefined : agentCardId(agent.id)}
      style={{ backgroundColor: color }}
      className={`relative isolate flex h-[21rem] w-56 shrink-0 snap-start flex-col justify-between overflow-hidden rounded-[28px] text-white transition-shadow duration-200 ${
        matched ? "shadow-[0_0_0_4px_var(--paper),0_0_0_8px_var(--signal)]" : ""
      }`}
    >
      <AgentPhoto agent={agent} />

      <span className="agent-photo-label relative mx-4 mt-4 w-fit rounded-full px-3 py-1 text-xs font-medium">
        {label}
      </span>

      <div className="agent-photo-caption relative isolate px-4 pb-4">
        <h3 className="text-lg/6 font-medium tracking-tight">{agent.name}</h3>
        <p className="mt-1.5 line-clamp-3 text-sm/5 text-white/90">
          {agent.description}
        </p>
        <Link
          href={`/agents/${agent.id}`}
          className="mt-4 block rounded-full bg-white py-2.5 text-center text-sm font-medium text-ink hover:bg-mist focus-visible:outline-white"
        >
          Open agent
        </Link>
      </div>
    </article>
  );
}
