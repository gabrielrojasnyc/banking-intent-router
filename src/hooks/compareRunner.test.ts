import { describe, expect, test, vi } from "vitest";
import { createCompareRunner, type CompareState } from "./compareRunner";

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("createCompareRunner", () => {
  test("a second submit while one is running makes no second request", () => {
    const request = vi.fn(() => deferred<string>().promise);
    const runner = createCompareRunner<string>({ request, onChange: () => {} });

    runner.run("freeze my card");
    runner.run("freeze my card");

    expect(request).toHaveBeenCalledTimes(1);
  });

  test("a result that lands after the query changed is dropped", async () => {
    const first = deferred<string>();
    const states: CompareState<string>[] = [];
    const runner = createCompareRunner<string>({ request: () => first.promise, onChange: (s) => states.push(s) });

    runner.run("freeze my card");
    runner.reset();
    first.resolve("answer for the old query");
    await first.promise;
    await Promise.resolve();

    expect(states[states.length - 1]).toEqual({ status: "idle" });
  });

  test("a finished run reports its result and allows another", async () => {
    const first = deferred<string>();
    const states: CompareState<string>[] = [];
    const request = vi.fn(() => first.promise);
    const runner = createCompareRunner<string>({ request, onChange: (s) => states.push(s) });

    runner.run("freeze my card");
    first.resolve("answer");
    await first.promise;
    await Promise.resolve();

    expect(states[states.length - 1]).toEqual({ status: "done", result: "answer" });
    runner.run("freeze my card");
    expect(request).toHaveBeenCalledTimes(2);
  });

  test("a failed run reports failure", async () => {
    const first = deferred<string>();
    const states: CompareState<string>[] = [];
    const runner = createCompareRunner<string>({ request: () => first.promise, onChange: (s) => states.push(s) });

    runner.run("freeze my card");
    first.reject(new Error("offline"));
    await first.promise.catch(() => {});
    await Promise.resolve();

    expect(states[states.length - 1]).toEqual({ status: "failed" });
  });

  test("an empty query is not sent", () => {
    const request = vi.fn(() => deferred<string>().promise);
    createCompareRunner<string>({ request, onChange: () => {} }).run("   ");
    expect(request).not.toHaveBeenCalled();
  });
});
