import { AGENTS } from "@/agents/registry";
import { DOMAINS } from "@/agents/types";
import { RouterHome } from "@/components/RouterHome";
import { SiteHeader } from "@/components/SiteHeader";

// The gallery needs card text and photo IDs. Each walkthrough stays on its detail page.
const cardGroups = DOMAINS.map(domain => ({
  domain,
  agents: AGENTS
    .filter(agent => agent.domain === domain)
    .map(({ id, name, cardDescription }) => ({ id, name, domain, cardDescription })),
}));

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <RouterHome groups={cardGroups} />
    </>
  );
}
