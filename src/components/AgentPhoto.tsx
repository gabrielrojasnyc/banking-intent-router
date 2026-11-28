import Image from "next/image";
import type { Agent } from "@/agents/types";
import "./agent-photo.css";

export function AgentPhoto({ agent }: { agent: Agent }) {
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
