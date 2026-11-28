"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RouteResponse } from "@/router/route";
import {
  createLiveRouter,
  RESTING_STATE,
  type LiveRouteState,
  type RequestRoute,
} from "./liveRouter";

const TYPING_PAUSE_MS = 250;

const requestRoute: RequestRoute = async (query, signal) => {
  const response = await fetch("/api/route", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query }),
    signal,
  });
  if (response.status === 204) return null;
  if (!response.ok)
    throw new Error(`Routing failed with status ${response.status}`);
  return (await response.json()) as RouteResponse;
};

interface LiveRoute {
  state: LiveRouteState;
  /** The answer for what is in the box now, without waiting out the typing pause. */
  flush: () => Promise<RouteResponse | null>;
}

export function useLiveRoute(
  query: string,
  pauseMs: number = TYPING_PAUSE_MS,
): LiveRoute {
  const [state, setState] = useState<LiveRouteState>(RESTING_STATE);
  const routerRef = useRef<ReturnType<typeof createLiveRouter> | null>(null);

  useEffect(() => {
    const router = createLiveRouter({
      request: requestRoute,
      onChange: setState,
      pauseMs,
    });
    routerRef.current = router;
    return () => router.dispose();
  }, [pauseMs]);

  useEffect(() => {
    routerRef.current?.setQuery(query);
  }, [query]);

  const flush = useCallback(
    () => routerRef.current?.flush() ?? Promise.resolve(null),
    [],
  );

  return { state, flush };
}
