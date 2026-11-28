import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { labPick } from "@/router/labPick";
import { routeQuery, type RouteResponse } from "@/router/route";
import {
  summarise,
  summariseLab,
  type LabRun, type EvalQuery, type EvalRun, type Summary } from "./score";

const REPEATS = 5;
const CONCURRENCY = 4;
const COMPARE_SUBSET = 50;

const BAR = {
  accuracyAll: 0.9,
  accuracyLookalike: 0.8,
  fiveRunAgreement: 0.98,
  p50Ms: 200,
  p95Ms: 500,
};

function loadQueries(): EvalQuery[] {
  const file = path.join(import.meta.dirname, "queries.jsonl");
  return readFileSync(file, "utf8")
    .split("\n")
    .filter((line) => line.trim().length > 0)
    .map((line) => JSON.parse(line) as EvalQuery);
}

async function runQuery(query: EvalQuery): Promise<EvalRun> {
  const responses: RouteResponse[] = [];
  for (let repeat = 0; repeat < REPEATS; repeat += 1) {
    const response = await routeQuery(query.query);
    if (response === null) throw new Error(`Query ${query.id} is empty.`);
    responses.push(response);
  }
  return { query, responses };
}

async function runAll(queries: EvalQuery[]): Promise<EvalRun[]> {
  const runs: EvalRun[] = new Array(queries.length);
  let next = 0;

  async function worker(): Promise<void> {
    while (next < queries.length) {
      const index = next;
      next += 1;
      runs[index] = await runQuery(queries[index]);
      process.stdout.write(`\r${index + 1}/${queries.length}`);
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  process.stdout.write("\n");
  return runs;
}

function percent(value: number | null): string {
  return value === null ? "n/a" : `${(value * 100).toFixed(1)}%`;
}

function printSummary(summary: Summary): void {
  const verdict = (met: boolean) => (met ? "met" : "MISSED");

  console.table([
    {
      measure: "Top-pick accuracy, all",
      value: percent(summary.accuracyAll),
      bar: "90%",
      result: verdict(summary.accuracyAll >= BAR.accuracyAll),
    },
    {
      measure: "Top-pick accuracy, look-alikes",
      value: percent(summary.accuracyLookalike),
      bar: "80%",
      result: verdict(summary.accuracyLookalike >= BAR.accuracyLookalike),
    },
    {
      measure: "Five-run agreement",
      value: percent(summary.fiveRunAgreement),
      bar: "98%",
      result: verdict(summary.fiveRunAgreement >= BAR.fiveRunAgreement),
    },
    {
      measure: "p50 latency",
      value: `${summary.p50Ms} ms`,
      bar: "200 ms",
      result: verdict(summary.p50Ms <= BAR.p50Ms),
    },
    {
      measure: "p95 latency",
      value: `${summary.p95Ms} ms`,
      bar: "500 ms",
      result: verdict(summary.p95Ms <= BAR.p95Ms),
    },
  ]);

  console.log(
    "By category:",
    Object.fromEntries(
      Object.entries(summary.byCategory).map(([k, v]) => [k, percent(v)]),
    ),
  );
  console.log(
    "Fallback responses (failed measurements):",
    summary.fallbackCount,
  );
  console.log("Most confused pairs:");
  console.table(summary.confusedPairs.slice(0, 10));
}

async function runCompare(queries: EvalQuery[]): Promise<void> {
  // Evenly spaced through the set, so the subset keeps the mix of categories.
  const stride = Math.max(1, Math.floor(queries.length / COMPARE_SUBSET));
  const subset = queries.filter((_, index) => index % stride === 0).slice(0, COMPARE_SUBSET);
  console.log(`Comparison model: ${subset.length} queries, ${REPEATS} times each.`);

  const runs: LabRun[] = [];
  for (const query of subset) {
    const picks = [];
    for (let repeat = 0; repeat < REPEATS; repeat += 1) picks.push(await labPick(query.query));
    runs.push({ query, picks });
    process.stdout.write(`\r${runs.length}/${subset.length}`);
  }
  process.stdout.write("\n");

  const summary = summariseLab(runs);
  const resultsDir = path.join(import.meta.dirname, "results");
  mkdirSync(resultsDir, { recursive: true });
  const outFile = path.join(resultsDir, `${new Date().toISOString().slice(0, 10)}-compare.json`);
  writeFileSync(outFile, JSON.stringify({ summary, runs }, null, 2));

  console.table([
    { measure: "Top-pick accuracy", value: percent(summary.accuracy) },
    { measure: "Five-run agreement", value: percent(summary.fiveRunAgreement) },
    { measure: "p50 latency", value: `${summary.p50Ms} ms` },
    { measure: "p95 latency", value: `${summary.p95Ms} ms` },
    { measure: "Failed calls", value: String(summary.failedCount) },
  ]);
  console.log(`Full results: ${outFile}`);
}

async function main(): Promise<void> {
  const queries = loadQueries();

  if (process.argv.includes("--compare")) {
    await runCompare(queries);
    return;
  }

  console.log(`Running ${queries.length} queries, ${REPEATS} times each.`);

  const runs = await runAll(queries);
  const summary = summarise(runs);

  const resultsDir = path.join(import.meta.dirname, "results");
  mkdirSync(resultsDir, { recursive: true });
  const outFile = path.join(
    resultsDir,
    `${new Date().toISOString().slice(0, 10)}.json`,
  );
  writeFileSync(outFile, JSON.stringify({ summary, runs }, null, 2));

  printSummary(summary);
  console.log(`Full results: ${outFile}`);

  if (summary.fallbackCount > 0) {
    console.error(
      "Some calls fell back to keywords. These numbers do not measure the router.",
    );
    process.exitCode = 1;
  }
}

main();
