import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { AGENTS } from "@/agents/registry";
import { AgentCard } from "./AgentCard";

test("each agent card shows its own customer-facing description", () => {
  const descriptions = new Set<string>();

  for (const agent of AGENTS) {
    const copy = agent.cardDescription;
    expect(copy, agent.id).toEqual(expect.any(String));
    expect(copy.trim(), agent.id).not.toBe("");
    expect(copy, agent.id).not.toBe(agent.description);
    expect(descriptions.has(copy), agent.id).toBe(false);
    descriptions.add(copy);

    const html = renderToStaticMarkup(createElement(AgentCard, { agent, matched: false }));
    expect(html, agent.id).toContain(`>${renderToStaticMarkup(copy)}</p>`);
  }
});

test("a detached match can enter immediately and keeps the row's scroll target unique", () => {
  const agent = AGENTS[0];
  const row = renderToStaticMarkup(createElement(AgentCard, { agent, matched: true }));
  const match = renderToStaticMarkup(createElement(AgentCard, { agent, matched: true, detached: true }));
  const scrollTarget = `id="agent-card-${agent.id}"`;

  expect(row).toContain(scrollTarget);
  expect(row).not.toContain("data-entered");
  expect(match).not.toContain(scrollTarget);
  expect(match).toContain("data-entered");
});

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
