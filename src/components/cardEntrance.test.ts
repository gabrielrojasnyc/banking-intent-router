import { afterEach, expect, test, vi } from "vitest";
import { observeCardEntrances } from "./cardEntrance";

afterEach(() => { vi.unstubAllGlobals(); });

function sampleCard() {
  const dataset: DOMStringMap = {};
  return {
    dataset,
    setAttribute(name: string, value: string) {
      if (name === "data-entered") dataset.entered = value;
    },
  };
}

test("one observer plays each card entrance once it is clearly visible", () => {
  const edge = sampleCard();
  const visible = sampleCard();
  const gallery = { querySelectorAll: vi.fn().mockReturnValue([edge, visible]) };
  const observer = { observe: vi.fn(), unobserve: vi.fn(), disconnect: vi.fn() };
  type Entry = { target: typeof edge; isIntersecting: boolean; intersectionRatio: number };
  let notify!: (entries: Entry[], source: typeof observer) => void;
  const Observer = vi.fn(function (callback: typeof notify) {
    notify = callback;
    return observer;
  });
  vi.stubGlobal("IntersectionObserver", Observer);

  const cleanup = observeCardEntrances(gallery as unknown as HTMLElement);
  expect(Observer).toHaveBeenCalledTimes(1);
  expect(gallery.querySelectorAll).toHaveBeenCalledWith(".agent-card");
  expect(observer.observe.mock.calls).toEqual([[edge], [visible]]);

  notify([
    { target: edge, isIntersecting: true, intersectionRatio: 0.001 },
    { target: visible, isIntersecting: true, intersectionRatio: 1 },
  ], observer);
  expect(edge.dataset.entered).toBeUndefined();
  expect(visible.dataset.entered).toBeDefined();
  expect(observer.unobserve.mock.calls).toEqual([[visible]]);

  cleanup?.();
  expect(observer.disconnect).toHaveBeenCalledTimes(1);
});
