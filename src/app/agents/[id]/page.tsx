import Link from "next/link";
import { notFound } from "next/navigation";
import { DOMAIN_META } from "@/agents/domainMeta";
import { AGENTS, agentById } from "@/agents/registry";
import { AgentPhoto } from "@/components/AgentPhoto";
import { SiteHeader } from "@/components/SiteHeader";

// Every agent page is prerendered from the registry, so nothing streams.
export const instant = false;

export function generateStaticParams() {
  return AGENTS.map((agent) => ({ id: agent.id }));
}

export default async function AgentPage(props: PageProps<"/agents/[id]">) {
  const { id } = await props.params;
  const agent = agentById(id);
  if (!agent) notFound();

  const { label, color } = DOMAIN_META[agent.domain];

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-6 pb-24 pt-10">
        <Link
          href="/"
          className="text-sm text-ink-soft underline-offset-4 hover:underline"
        >
          Back to search
        </Link>

        <div
          style={{ backgroundColor: color }}
          className="agent-detail-cover relative isolate mt-6 flex min-h-64 flex-col items-start justify-between overflow-hidden rounded-[28px] text-white"
        >
          <AgentPhoto agent={agent} />
          <span className="agent-photo-label relative mx-8 mt-8 rounded-full px-3 py-1 text-xs font-medium">
            {label}
          </span>
          <div className="agent-photo-caption relative isolate mt-16 w-full px-8 pb-8">
            <h1 className="text-4xl font-medium tracking-tight">{agent.name}</h1>
            <p className="mt-3 max-w-md text-base/7 text-white/90">
              {agent.cardDescription}
            </p>
          </div>
        </div>

        <dl className="mt-8 space-y-6">
          <div>
            <dt className="text-sm text-ink-soft">It would ask you</dt>
            <dd className="mt-1 text-xl tracking-tight">
              {agent.stub.asksNext}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-ink-soft">Then it would</dt>
            <dd className="mt-1 text-xl tracking-tight">
              {agent.stub.wouldDo}
            </dd>
          </div>
        </dl>

        <p className="mt-10 rounded-2xl bg-mist p-4 text-sm/6 text-ink-soft">
          This agent is a stand-in. The demonstration is about reaching it:
          nothing here moves money or touches an account.
        </p>
      </main>
    </>
  );
}
