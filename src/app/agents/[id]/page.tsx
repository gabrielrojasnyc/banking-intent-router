import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DOMAIN_META } from "@/agents/domainMeta";
import { AGENTS, agentById } from "@/agents/registry";
import { BANK_NAME } from "@/brand";
import { AgentPhoto } from "@/components/AgentPhoto";
import { AgentWalkthrough } from "@/components/AgentWalkthrough";
import { SiteHeader } from "@/components/SiteHeader";

export const instant = false;

export function generateStaticParams() {
  return AGENTS.map(agent => ({ id: agent.id }));
}

async function getPageAgent({ params }: PageProps<"/agents/[id]">) {
  const { id } = await params;
  const agent = agentById(id);
  if (!agent) notFound();
  return agent;
}

export async function generateMetadata(props: PageProps<"/agents/[id]">): Promise<Metadata> {
  const agent = await getPageAgent(props);
  return { title: `${agent.name} | ${BANK_NAME}`, description: agent.cardDescription };
}

export default async function AgentPage(props: PageProps<"/agents/[id]">) {
  const agent = await getPageAgent(props);
  const { label, color } = DOMAIN_META[agent.domain];

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl px-6 pt-4 pb-16 sm:pt-6 lg:pb-24">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-sm text-sm font-medium text-ink-soft hover:text-ink"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Back to search
        </Link>

        <div className="mt-5 grid gap-8 lg:grid-cols-[minmax(0,0.93fr)_minmax(0,1.07fr)] lg:gap-14">
          <header
            style={{ backgroundColor: color }}
            className="agent-detail-cover relative isolate flex min-h-60 flex-col items-start justify-between overflow-hidden rounded-[28px] text-white sm:min-h-72 lg:min-h-[29rem]"
          >
            <AgentPhoto agent={agent} />
            <span className="agent-photo-label relative mx-6 mt-6 rounded-full px-3 py-1 text-xs font-medium sm:mx-8 sm:mt-8">
              {label}
            </span>
            <div className="agent-photo-caption relative isolate mt-12 w-full px-6 pb-6 sm:px-8 sm:pb-8">
              <h1 className="max-w-[16ch] text-4xl/[1.03] font-medium tracking-[-0.04em] sm:text-5xl">
                {agent.name}
              </h1>
              <p className="mt-3 max-w-sm text-base/6 text-white/90">{agent.cardDescription}</p>
            </div>
          </header>

          <AgentWalkthrough agent={agent} />
        </div>

        <div className="mt-10 grid gap-7 border-t border-line pt-7 sm:grid-cols-2 sm:gap-12 lg:mt-12 lg:grid-cols-[minmax(0,0.93fr)_minmax(0,1.07fr)] lg:gap-14">
          <section>
            <h2 className="text-sm font-medium text-ink-soft">Example request</h2>
            <blockquote className="mt-3 max-w-md text-xl/7 tracking-tight">
              &ldquo;{agent.description}&rdquo;
            </blockquote>
          </section>
          <section>
            <h2 className="text-sm font-medium text-ink-soft">What this agent does</h2>
            <p className="mt-3 max-w-md text-lg/7">{agent.stub.wouldDo}</p>
            <Link
              href={`/#domain-${agent.domain}`}
              className="mt-4 inline-flex items-center gap-1.5 rounded-sm text-sm font-medium underline decoration-ink/35 underline-offset-4 hover:decoration-ink"
            >
              Browse {label.toLowerCase()}
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </Link>
          </section>
        </div>
      </main>
    </>
  );
}
