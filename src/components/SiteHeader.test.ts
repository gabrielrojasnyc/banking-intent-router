import { existsSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { SiteHeader } from "./SiteHeader";

test("the home link shows the San Sebastioan name and bank icon", () => {
  const header = renderToStaticMarkup(createElement(SiteHeader));
  const homeLink = header.match(/<a\b[^>]*href="\/"[^>]*>([\s\S]*?)<\/a>/)?.[1];

  expect(homeLink).toContain("San Sebastioan");
  expect(homeLink).toContain('src="/icon.png"');
  expect(homeLink).toContain('alt=""');
  expect(existsSync(new URL("../app/icon.png", import.meta.url))).toBe(true);
});
