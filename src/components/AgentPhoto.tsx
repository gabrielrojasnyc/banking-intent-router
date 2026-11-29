import Image from "next/image";
import type { AgentCardInfo } from "@/agents/types";
import "./agent-photo.css";

export function AgentPhoto({ agent }: { agent: AgentCardInfo }) {
  return (
    <Image
      src={`/images/agents/${agent.domain}/${agent.id}.webp`}
      alt=""
      fill
      unoptimized
      className="pointer-events-none object-cover object-[50%_28%]"
    />
  );
}
