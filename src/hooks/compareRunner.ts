export type CompareState<Result> =
  | { status: "idle" }
  | { status: "running" }
  | { status: "failed" }
  | { status: "done"; result: Result };

interface CompareRunnerOptions<Result> {
  request: (query: string) => Promise<Result>;
  onChange: (state: CompareState<Result>) => void;
}

/**
 * Runs one paid comparison at a time. A repeat submit while one is running is
 * ignored, and a result that lands after the query changed is dropped.
 */
export function createCompareRunner<Result>({
  request,
  onChange,
}: CompareRunnerOptions<Result>) {
  let running = false;
  let ticket = 0;

  return {
    run(query: string): void {
      if (running || query.trim().length === 0) return;

      running = true;
      ticket += 1;
      const mine = ticket;
      onChange({ status: "running" });

      request(query).then(
        (result) => {
          if (mine !== ticket) return;
          running = false;
          onChange({ status: "done", result });
        },
        () => {
          if (mine !== ticket) return;
          running = false;
          onChange({ status: "failed" });
        },
      );
    },

    /** The query changed: forget any run in progress and return to idle. */
    reset(): void {
      ticket += 1;
      running = false;
      onChange({ status: "idle" });
    },
  };
}
