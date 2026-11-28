import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { AGENTS } from "@/agents/registry";
import { AgentCard } from "./AgentCard";

test("every agent card displays its own local photo", () => {
  const photos = new Set<string>();

  for (const agent of AGENTS) {
    const html = renderToStaticMarkup(createElement(AgentCard, { agent, matched: false }));
    const src = html.match(/<img\b[^>]*\bsrc="([^"]+)"/)?.[1];
    expect(src, agent.id).toBe(`/images/agents/${agent.domain}/${agent.id}.webp`);

    const file = readFileSync(resolve("public", `.${src}`));
    expect(file.toString("ascii", 8, 12), agent.id).toBe("WEBP");
    const hash = createHash("sha256").update(file).digest("hex");
    expect(photos.has(hash), agent.id).toBe(false);
    photos.add(hash);
  }
});
