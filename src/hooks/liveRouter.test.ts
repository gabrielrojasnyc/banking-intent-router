import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { RouteResponse } from "@/router/route";
import {
  createLiveRouter,
  type LiveRouteState,
  type RequestRoute,
} from "./liveRouter";

function responseFor(query: string): RouteResponse {
  return {
    query,
    decision: {
      agentId: "freeze_card",
      confidence: 0.9,
      needsHuman: 0,
      latencyMs: 80,
      source: "jev",
      modelId: "jev",
      top: [],
    },
    outcome: { kind: "routed", agentId: "freeze_card", offerHuman: false },
  };
}

/** A request the test resolves by hand, so response order is under its control. */
function deferredRequests() {
  const pending: Array<{
    query: string;
    signal: AbortSignal;
    resolve: (r: RouteResponse | null) => void;
  }> = [];
  const request: RequestRoute = (query, signal) =>
    new Promise((resolve) => pending.push({ query, signal, resolve }));
  return { pending, request: vi.fn(request) };
}

describe("createLiveRouter", () => {
  let states: LiveRouteState[];
  const onChange = (state: LiveRouteState) => states.push(state);
  const latest = () => states[states.length - 1];

  beforeEach(() => {
    vi.useFakeTimers();
    states = [];
  });
  afterEach(() => vi.useRealTimers());

  test("waits for the typing pause before calling", () => {
    const { request } = deferredRequests();
    const router = createLiveRouter({ request, onChange, pauseMs: 250 });

    router.setQuery("freeze");
    vi.advanceTimersByTime(249);
    expect(request).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(request).toHaveBeenCalledTimes(1);
    expect(latest().pending).toBe(true);
  });

  test("a new keystroke aborts the request in flight", () => {
    const { pending, request } = deferredRequests();
    const router = createLiveRouter({ request, onChange, pauseMs: 250 });

    router.setQuery("freeze");
    vi.advanceTimersByTime(250);
    router.setQuery("freeze my");

    expect(pending[0].signal.aborted).toBe(true);
  });

  test("a slow older response never replaces a newer one", async () => {
    const { pending, request } = deferredRequests();
    const router = createLiveRouter({ request, onChange, pauseMs: 250 });

    router.setQuery("lost");
    vi.advanceTimersByTime(250);
    router.setQuery("lost card");
    vi.advanceTimersByTime(250);

    pending[1].resolve(responseFor("lost card"));
    await vi.runAllTimersAsync();
    pending[0].resolve(responseFor("lost"));
    await vi.runAllTimersAsync();

    expect(latest().response?.query).toBe("lost card");
    expect(latest().pending).toBe(false);
  });

  test("clearing the box returns to the resting state without a call", () => {
    const { request } = deferredRequests();
    const router = createLiveRouter({ request, onChange, pauseMs: 250 });

    router.setQuery("freeze");
    router.setQuery("   ");
    vi.advanceTimersByTime(1000);

    expect(request).not.toHaveBeenCalled();
    expect(latest()).toEqual({ response: null, pending: false, failed: false });
  });

  test("a failed request reports failure instead of hanging", async () => {
    const request: RequestRoute = () => Promise.reject(new Error("offline"));
    const router = createLiveRouter({ request, onChange, pauseMs: 250 });

    router.setQuery("freeze");
    await vi.advanceTimersByTimeAsync(250);

    expect(latest()).toEqual({ response: null, pending: false, failed: true });
  });

  test("flush sends at once instead of waiting for the pause, and resolves with the answer", async () => {
    const { pending, request } = deferredRequests();
    const router = createLiveRouter({ request, onChange, pauseMs: 250 });

    router.setQuery("freeze my card");
    const flushed = router.flush();
    expect(request).toHaveBeenCalledTimes(1);

    pending[0].resolve(responseFor("freeze my card"));
    expect((await flushed)?.query).toBe("freeze my card");
  });

  test("flush during a request in flight waits for it instead of sending again", async () => {
    const { pending, request } = deferredRequests();
    const router = createLiveRouter({ request, onChange, pauseMs: 250 });

    router.setQuery("freeze my card");
    vi.advanceTimersByTime(250);
    const flushed = router.flush();
    expect(request).toHaveBeenCalledTimes(1);

    pending[0].resolve(responseFor("freeze my card"));
    expect((await flushed)?.query).toBe("freeze my card");
  });

  test("flush with nothing typed resolves to null without a call", async () => {
    const { request } = deferredRequests();
    const router = createLiveRouter({ request, onChange, pauseMs: 250 });
    expect(await router.flush()).toBeNull();
    expect(request).not.toHaveBeenCalled();
  });
});
