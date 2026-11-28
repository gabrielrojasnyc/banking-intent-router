import type { RouteResponse } from "@/router/route";

export interface LiveRouteState {
  response: RouteResponse | null;
  pending: boolean;
  failed: boolean;
}

export type RequestRoute = (
  query: string,
  signal: AbortSignal,
) => Promise<RouteResponse | null>;

export const RESTING_STATE: LiveRouteState = {
  response: null,
  pending: false,
  failed: false,
};

interface LiveRouterOptions {
  request: RequestRoute;
  onChange: (state: LiveRouteState) => void;
  pauseMs: number;
}

/**
 * Routes as the person types: waits for a pause, cancels the request in
 * flight on each keystroke, and drops any response that is no longer the latest.
 */
export function createLiveRouter({
  request,
  onChange,
  pauseMs,
}: LiveRouterOptions) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let waitingQuery: string | null = null;
  let inFlight: AbortController | undefined;
  let inFlightResult: Promise<RouteResponse | null> | null = null;
  let latestTicket = 0;
  let lastResponse: RouteResponse | null = null;

  function cancelPending(): void {
    clearTimeout(timer);
    timer = undefined;
    waitingQuery = null;
    inFlight?.abort();
    inFlight = undefined;
    inFlightResult = null;
  }

  async function send(
    query: string,
    ticket: number,
  ): Promise<RouteResponse | null> {
    const controller = new AbortController();
    inFlight = controller;
    onChange({ response: lastResponse, pending: true, failed: false });

    try {
      const response = await request(query, controller.signal);
      if (ticket !== latestTicket) return null;
      lastResponse = response;
      onChange({ response, pending: false, failed: false });
      return response;
    } catch {
      if (ticket !== latestTicket) return null;
      lastResponse = null;
      onChange({ response: null, pending: false, failed: true });
      return null;
    }
  }

  function start(query: string, ticket: number): Promise<RouteResponse | null> {
    timer = undefined;
    waitingQuery = null;
    inFlightResult = send(query, ticket);
    return inFlightResult;
  }

  return {
    setQuery(query: string): void {
      cancelPending();
      latestTicket += 1;
      const ticket = latestTicket;

      if (query.trim().length === 0) {
        lastResponse = null;
        onChange(RESTING_STATE);
        return;
      }

      waitingQuery = query;
      timer = setTimeout(() => void start(query, ticket), pauseMs);
    },

    /**
     * The answer for what is in the box right now: skips the rest of the
     * typing pause, or waits for the request already in flight.
     */
    flush(): Promise<RouteResponse | null> {
      if (waitingQuery !== null) {
        clearTimeout(timer);
        return start(waitingQuery, latestTicket);
      }
      return inFlightResult ?? Promise.resolve(lastResponse);
    },

    dispose(): void {
      cancelPending();
      latestTicket += 1;
    },
  };
}
