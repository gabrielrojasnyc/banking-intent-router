import { ArrowRight, ChevronDown, MessageCircle } from "lucide-react";
import Link from "next/link";
import { agentById } from "@/agents/registry";
import type { Agent } from "@/agents/types";

export function AgentWalkthrough({ agent }: { agent: Agent }) {
  const questionId = `question-${agent.id}`;
  return (
    <section aria-labelledby={questionId} className="min-w-0 self-center">
      <p className="flex items-center gap-2 text-sm font-medium text-ink-soft">
        <MessageCircle aria-hidden="true" className="size-4" />
        Try an example
      </p>
      <h2 id={questionId} className="mt-3 text-3xl/[1.12] font-medium tracking-tight sm:text-4xl">
        {agent.stub.asksNext}
      </h2>
      <p className="mt-3 text-base/6 text-ink-soft">
        Open a sample answer to see what the agent would do.
      </p>

      <div className="mt-6 space-y-2.5">
        {agent.examples.map(([reply, nextStep, nextAgentId], index) => {
          const nextAgent = nextAgentId ? agentById(nextAgentId) : undefined;
          return (
            <details
              key={reply}
              name={`examples-${agent.id}`}
              open={index === 0}
              className="group rounded-2xl border border-line bg-paper open:border-signal/55 open:bg-signal/[0.06]"
            >
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-5 py-3.5 text-base/6 font-medium hover:bg-ink/[0.025] focus-visible:-outline-offset-3 [&::-webkit-details-marker]:hidden">
                {reply}
                <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-ink-soft group-open:rotate-180 motion-safe:transition-transform" />
              </summary>
              <div className="mx-5 mb-5 border-l-2 border-signal ps-4">
                <p className="text-sm/6 text-ink">{nextStep}</p>
                {nextAgent && (
                  <Link
                    href={`/agents/${nextAgent.id}`}
                    className="mt-2 inline-flex items-center gap-1.5 rounded-sm text-sm/6 font-medium underline decoration-ink/35 underline-offset-4 hover:decoration-ink"
                  >
                    {nextAgent.name}
                    <ArrowRight aria-hidden="true" className="size-3.5" />
                  </Link>
                )}
              </div>
            </details>
          );
        })}
      </div>
    </section>
  );
}
