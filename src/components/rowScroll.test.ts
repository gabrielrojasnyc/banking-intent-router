import { describe, expect, test } from "vitest";
import { rowScrollLeftToCentre } from "./rowScroll";

describe("rowScrollLeftToCentre", () => {
  test("centres a card that sits to the right of the visible row", () => {
    // Row is 1000 wide at x=0, scrolled 0. Card is 200 wide at x=1400.
    const left = rowScrollLeftToCentre({ scrollLeft: 0, rowLeft: 0, rowWidth: 1000, cardLeft: 1400, cardWidth: 200 });
    expect(left).toBe(1000);
  });

  test("accounts for how far the row is already scrolled and where it sits on the page", () => {
    // Row starts at x=50 and is scrolled 300. Card appears at x=250 on screen.
    const left = rowScrollLeftToCentre({ scrollLeft: 300, rowLeft: 50, rowWidth: 1000, cardLeft: 250, cardWidth: 200 });
    expect(left).toBe(100);
  });

  test("never scrolls before the start of the row", () => {
    const left = rowScrollLeftToCentre({ scrollLeft: 0, rowLeft: 0, rowWidth: 1000, cardLeft: 24, cardWidth: 200 });
    expect(left).toBe(0);
  });
});
