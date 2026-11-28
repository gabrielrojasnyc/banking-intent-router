import Link from "next/link";
import { DOMAIN_META } from "@/agents/domainMeta";
import type { Agent } from "@/agents/types";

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
  const { label, color, icon: Icon } = DOMAIN_META[agent.domain];

  return (
    <article
      id={detached ? undefined : agentCardId(agent.id)}
      style={{ backgroundColor: color }}
      className={`relative flex h-72 w-56 shrink-0 snap-start flex-col justify-between overflow-hidden rounded-[28px] p-5 text-white transition-shadow duration-200 ${
        matched ? "shadow-[0_0_0_4px_var(--paper),0_0_0_8px_var(--signal)]" : ""
      }`}
    >
      <Icon
        aria-hidden
        className="absolute -right-8 -top-6 size-44 opacity-10"
        strokeWidth={1}
      />

      <span className="relative w-fit rounded-full bg-white/15 px-3 py-1 text-xs font-medium">
        {label}
      </span>

      <div className="relative">
        <h3 className="text-lg/6 font-medium tracking-tight">{agent.name}</h3>
        <p className="mt-1.5 line-clamp-3 text-sm/5 text-white/75">
          {agent.description}
        </p>
        <Link
          href={`/agents/${agent.id}`}
          className="mt-4 block rounded-full bg-white py-2.5 text-center text-sm font-medium text-ink hover:bg-mist"
        >
          Open agent
        </Link>
      </div>
    </article>
  );
}
