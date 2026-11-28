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
  let inFlight: AbortController | undefined;
  let latestTicket = 0;
  let lastResponse: RouteResponse | null = null;

  function cancelPending(): void {
    clearTimeout(timer);
    inFlight?.abort();
    inFlight = undefined;
  }

  async function send(query: string, ticket: number): Promise<void> {
    const controller = new AbortController();
    inFlight = controller;
    onChange({ response: lastResponse, pending: true, failed: false });

    try {
      const response = await request(query, controller.signal);
      if (ticket !== latestTicket) return;
      lastResponse = response;
      onChange({ response, pending: false, failed: false });
    } catch {
      if (ticket !== latestTicket) return;
      lastResponse = null;
      onChange({ response: null, pending: false, failed: true });
    }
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

      timer = setTimeout(() => void send(query, ticket), pauseMs);
    },

    dispose(): void {
      cancelPending();
      latestTicket += 1;
    },
  };
}
