import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import AgentPage from "./page";

test("the damaged-card page offers a visible example and a path for a missing card", async () => {
  const page = await AgentPage({
    params: Promise.resolve({ id: "replace_damaged_card" }),
    searchParams: Promise.resolve({}),
  });
  const html = renderToStaticMarkup(page);
  const examples = html.match(/<details\b[^>]*>/g) ?? [];

  expect(examples.length).toBeGreaterThanOrEqual(2);
  expect(examples.filter(tag => /\bopen=""/.test(tag))).toHaveLength(1);
  expect(html).toContain("What is wrong with the card?");
  expect(html).toContain('href="/agents/report_lost_card"');
  expect(html).toContain('href="/#domain-cards"');
});

test("the question label stays unique when the browser keeps a previous agent page mounted", async () => {
  const labelIds = new Set<string>();
  for (const id of ["replace_damaged_card", "report_lost_card"]) {
    const page = await AgentPage({ params: Promise.resolve({ id }), searchParams: Promise.resolve({}) });
    const html = renderToStaticMarkup(page);
    const labelId = html.match(/<section aria-labelledby="([^"]+)"/)?.[1] ?? "";
    expect(labelId).toBeTruthy();
    expect(html).toContain(`<h2 id="${labelId}"`);
    labelIds.add(labelId);
  }
  expect(labelIds.size).toBe(2);
});
