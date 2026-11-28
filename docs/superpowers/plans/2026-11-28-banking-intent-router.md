# Banking Intent Router Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A search-bar-only page for a fictional bank that routes each typed intent to one of roughly 200 stub agents with one Jev call, shows the real confidence and latency, and backs its claims with a measured test set.

**Architecture:** One typed agent registry feeds both the router's option map and the UI. A server endpoint makes a single Jev decision call (a choice over every agent plus a yes/no for "needs a human"), then pure gate logic turns the answer into an outcome. A local keyword match stands in when the call fails. An eval script runs 300 labelled queries through the same code path.

**Tech Stack:** Next.js (App Router), TypeScript, Tailwind, Geist font, AI SDK 7 (`experimental_decide`, model `typesafe-ai/jev` through Vercel AI Gateway), Vitest, npm, Vercel.

**Spec:** [docs/superpowers/specs/2026-11-28-banking-intent-router-design.md](../specs/2026-11-28-banking-intent-router-design.md). Visual reference: [reference-style.webp](../specs/reference-style.webp).

## Global Constraints

- Flat routing only: one choice question over the whole registry per query. No shortlist, no two-stage.
- Jev allows at most 255 options per choice. Registry size, including `none_of_these`, stays between 180 and 254.
- Only the query text is sent to Jev. No extra context.
- Every number shown in the UI (confidence, probabilities, latency) comes from the real call. No mock stands in for the model anywhere outside unit tests.
- The UI never says "milliseconds" as a claim. It shows the measured latency.
- The bank is fictional: its own name, no real bank's branding, no stock photography.
- Agents are stubs. No real banking actions, accounts, or sign-in.
- Query is capped at 280 characters and passed as data only.
- Compare mode runs on submit only, never while typing.
- `experimental_evaluate` is a deprecated alias. Use `experimental_decide`.
- Written copy and commit messages use no em dashes and no double dashes.
- Fixed starting values: confidence gate `0.6`, needs-human gate `0.7`, Jev timeout `1500` ms, typing pause `250` ms, top list length `5`.

## Review Focus

Each line has its test in the task named.

1. Empty or whitespace-only query: no Jev call is made and the page shows its resting state (Task 5).
2. Responses arriving out of order while typing: an older response never replaces a newer one (Task 7).
3. Jev returns an agent id that is not in the registry, or omits probabilities: treated as a failed call and served by the fallback, labelled as such (Task 5).
4. A pasted query far over 280 characters: truncated before the call, never rejected with an error (Task 5).
5. Jev confidently picks `none_of_these`: the page says no agent fits and offers a person, and does not open a stub (Task 3).

## File Structure

```
src/
  agents/
    types.ts            Agent, Domain, NONE_ID
    domains/*.ts        one file per domain, exporting Agent[]
    registry.ts         AGENTS, agentById, choiceCriteria
  router/
    types.ts            Decision, RouteOutcome, Thresholds
    decide.ts           the single Jev call
    gate.ts             pure: Decision -> RouteOutcome
    fallback.ts         pure: keyword match over the registry
    route.ts            decide, then fallback on failure, then gate
  app/
    page.tsx            front page
    agents/[id]/page.tsx  agent stub
    api/route/route.ts  POST: query -> RouteResponse
    api/compare/route.ts POST: query -> CompareResponse
  components/
    SearchBar.tsx  DecisionPanel.tsx  AgentRow.tsx  AgentCard.tsx  ComparePanel.tsx
  hooks/
    useLiveRoute.ts     typing pause, cancellation, ordering
eval/
  queries.jsonl         300 labelled queries
  score.ts              pure scoring rules
  run.ts                runs queries, writes eval/results/<date>.json and a summary
scripts/
  smoke.ts              one live Jev call
```

---

### Task 1: Project scaffold and one live Jev call

This task proves the foundation the whole plan stands on. If it fails, stop and report.

**Files:**
- Create: Next.js project in the repo root, `scripts/smoke.ts`, `.env.example`, `vitest.config.ts`

**Interfaces:**
- Produces: a working `npm test`, `npm run dev`, and `npm run smoke`.

- [ ] **Step 1:** Run `git init`, then scaffold with `npx create-next-app@latest . --typescript --tailwind --app --src-dir --eslint --use-npm`. Keep the existing `docs/` folder. Install `ai` (7.0.105 or later), `vitest`, and `tsx`. Add scripts `test` (`vitest run`), `smoke` (`tsx scripts/smoke.ts`), `eval` (`tsx eval/run.ts`).
- [ ] **Step 2:** Create `.env.example` listing `AI_GATEWAY_API_KEY`, `COMPARE_MODEL`, and `TYPESAFE_API_KEY` (direct access, used only if the Gateway does not expose Jev). Link the Vercel project and run `vercel env pull .env.local`.
- [ ] **Step 3:** Write `scripts/smoke.ts`. It calls `experimental_decide` with `model: 'typesafe-ai/jev'`, `state: 'I think someone used my card in Lisbon'`, a `choice` question named `agent` with three criteria (`card_fraud_report`, `freeze_card`, `dispute_charge`, each with a one-line description), and a `boolean` question named `needs_human`. It prints the full `result.answers` object, `result.response.modelId`, and the elapsed time.
- [ ] **Step 4:** Run `npm run smoke`.
  Expected: a choice of `card_fraud_report` or similar, a probability per option, a confidence number, a boolean probability, and a latency.
  Record in the commit message the exact field names for the choice's per-option probabilities and confidence, and for the boolean's probability. Task 5 maps from these.
- [ ] **Step 5:** If the Gateway rejects the model, install `@ai-sdk/typesafe-ai`, switch the script to `typeSafeAi.decisionModel('jev-latest')` with `TYPESAFE_API_KEY`, and rerun. If neither path works, stop here and report: access is the blocker, and no mock replaces it.
- [ ] **Step 6:** Commit. Message explains that the live call is proven before anything is built on it.

---

### Task 2: Agent registry

**Files:**
- Create: `src/agents/types.ts`, `src/agents/domains/{cards,payments,disputes,accounts,lending,investing,fraud,business,support,settings}.ts`, `src/agents/registry.ts`
- Test: `src/agents/registry.test.ts`

**Interfaces:**
- Produces:
  ```ts
  type Domain = 'cards' | 'payments' | 'disputes' | 'accounts' | 'lending'
              | 'investing' | 'fraud' | 'business' | 'support' | 'settings';
  interface Agent {
    id: string;            // snake_case, unique
    name: string;          // shown on the card
    description: string;   // written for the router, 140 characters or fewer
    domain: Domain;
    stub: { asksNext: string; wouldDo: string };
  }
  const NONE_ID = 'none_of_these';
  const AGENTS: readonly Agent[];                      // excludes the none option
  function agentById(id: string): Agent | undefined;
  function choiceCriteria(): Record<string, string>;   // every agent id -> description, plus NONE_ID
  ```

- [ ] **Step 1: Write the failing tests**
  ```ts
  test('ids are unique and snake_case', ...)            // /^[a-z][a-z0-9_]*$/
  test('size fits one Jev choice', () => {
    const n = Object.keys(choiceCriteria()).length;
    expect(n).toBeGreaterThanOrEqual(180);
    expect(n).toBeLessThanOrEqual(254);
  });
  test('every domain has at least 12 agents', ...)
  test('descriptions are 140 characters or fewer and unique', ...)
  test('criteria include the none option', () =>
    expect(choiceCriteria()[NONE_ID]).toBeDefined());
  test('look-alike groups exist', () => {
    for (const id of ['report_lost_card', 'freeze_card', 'card_fraud_report',
                      'dispute_charge', 'duplicate_charge', 'replace_damaged_card'])
      expect(agentById(id)).toBeDefined();
  });
  ```
- [ ] **Step 2:** Run `npm test`. Expected: FAIL, module not found.
- [ ] **Step 3:** Write the types, then the ten domain files, then the registry. Aim for about 200 agents. Each description says what the person wants in their words, not what the system does, and separates the agent from its look-alikes in the description itself (for example, lost card says the card is gone; freeze says the card is in hand or may turn up). Build at least six look-alike groups across domains. The `none_of_these` description reads: "The request is not about banking, or no banking service fits it."
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit.

---

### Task 3: Gate logic

**Files:**
- Create: `src/router/types.ts`, `src/router/gate.ts`
- Test: `src/router/gate.test.ts`

**Interfaces:**
- Produces:
  ```ts
  interface Decision {
    agentId: string;
    confidence: number;                       // 0 to 1
    probabilities: Record<string, number>;    // every option
    needsHuman: number;                       // 0 to 1
    latencyMs: number;
    source: 'jev' | 'fallback';
    modelId: string | null;
  }
  interface Thresholds { confidence: number; needsHuman: number }
  const DEFAULT_THRESHOLDS: Thresholds;       // { confidence: 0.6, needsHuman: 0.7 }
  type RouteOutcome =
    | { kind: 'routed'; agentId: string; offerHuman: boolean }
    | { kind: 'did_you_mean'; candidates: string[]; offerHuman: boolean }   // top three, never NONE_ID
    | { kind: 'no_agent'; offerHuman: true };
  function topProbabilities(d: Decision, n: number): Array<{ agentId: string; probability: number }>;
  function resolveOutcome(d: Decision, t?: Thresholds): RouteOutcome;
  ```

- [ ] **Step 1: Write the failing tests**
  ```ts
  test('confident pick routes', ...)                    // confidence 0.91 -> routed, offerHuman false
  test('needs-human above gate offers a person', ...)   // needsHuman 0.8 -> offerHuman true
  test('below the gate shows the top three', ...)       // confidence 0.4 -> did_you_mean, 3 candidates, sorted
  test('did_you_mean never lists the none option', ...)
  test('confident none_of_these means no agent', ...)   // agentId NONE_ID, 0.9 -> { kind: 'no_agent', offerHuman: true }
  test('gate boundary is inclusive', ...)               // confidence exactly 0.6 -> routed
  test('fallback decisions never route on their own', ...) // source 'fallback' -> did_you_mean regardless of confidence
  ```
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement `resolveOutcome` and `topProbabilities` as pure functions.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit.

---

### Task 4: Keyword fallback

**Files:**
- Create: `src/router/fallback.ts`
- Test: `src/router/fallback.test.ts`

**Interfaces:**
- Consumes: `AGENTS`, `Decision`.
- Produces: `function keywordDecision(query: string): Decision` with `source: 'fallback'`, `modelId: null`, `needsHuman: 0`, `latencyMs` measured.

- [ ] **Step 1: Write the failing tests**
  ```ts
  test('matches on name and description words', () =>
    expect(keywordDecision('freeze my card').agentId).toBe('freeze_card'));
  test('probabilities sum to 1 across scored agents', ...)
  test('no overlap at all picks none_of_these', () =>
    expect(keywordDecision('zzzz qqqq').agentId).toBe(NONE_ID));
  test('is marked as fallback', ...)
  ```
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement: lowercase, strip punctuation, drop a short stop-word list, score each agent by count of query words found in its name and description with name hits weighted double, normalise scores into probabilities, and set confidence to the top probability.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit.

---

### Task 5: The route call and its endpoint

**Files:**
- Create: `src/router/decide.ts`, `src/router/route.ts`, `src/app/api/route/route.ts`
- Test: `src/router/route.test.ts`

**Interfaces:**
- Consumes: `choiceCriteria`, `agentById`, `keywordDecision`, `resolveOutcome`, `topProbabilities`.
- Produces:
  ```ts
  // decide.ts
  type DecideFn = (query: string, signal?: AbortSignal) => Promise<Decision>;
  const jevDecide: DecideFn;                 // experimental_decide, 1500 ms timeout, throws on failure
  const MAX_QUERY_LENGTH = 280;
  // route.ts
  interface RouteResponse {
    query: string;                            // as sent to the router, after trimming and capping
    decision: Omit<Decision, 'probabilities'> & { top: Array<{ agentId: string; probability: number }> };
    outcome: RouteOutcome;
  }
  function routeQuery(query: string, deps?: { decide?: DecideFn }, signal?: AbortSignal): Promise<RouteResponse | null>;
  // POST /api/route  body { query: string }  ->  200 RouteResponse | 204 for an empty query
  ```
  The choice question's instruction is: "Which banking service does the customer need?" The boolean question's instruction is: "Is the customer asking for a human, or showing distress or vulnerability such as a bereavement or fraud in progress?"

- [ ] **Step 1: Write the failing tests** using an injected `decide`:
  ```ts
  test('empty or whitespace query makes no call and returns null', ...)   // decide not called
  test('query is trimmed and capped at 280 characters', ...)              // decide receives 280 chars
  test('returns top five and the gate outcome', ...)
  test('decide throwing falls back to keywords, labelled fallback', ...)
  test('unknown agent id from the model is treated as a failure', ...)    // falls back
  test('missing probabilities from the model is treated as a failure', ...)
  ```
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement `jevDecide` using the field names recorded in Task 1. Measure `latencyMs` around the call with `performance.now()`. Validate the answer inside `jevDecide` and throw when the agent id is not in `choiceCriteria()` or probabilities are absent.
- [ ] **Step 4:** Implement `routeQuery` and the POST handler. The handler passes the request's abort signal through.
- [ ] **Step 5:** Run. Expected: PASS.
- [ ] **Step 6:** With `npm run dev` running, POST `{"query":"I lost my card"}` to `/api/route` with curl. Expected: `source: "jev"`, a real `latencyMs`, `report_lost_card` at or near the top.
- [ ] **Step 7:** Commit.

---

### Task 6: Test set and measurement

**Files:**
- Create: `eval/queries.jsonl`, `eval/score.ts`, `eval/run.ts`
- Test: `eval/score.test.ts`

**Interfaces:**
- Consumes: `routeQuery`, `jevDecide`.
- Produces:
  ```ts
  type Category = 'clear' | 'lookalike' | 'compound' | 'vague' | 'none';
  interface EvalQuery { id: string; query: string; category: Category; labels: string[] }  // 'none' uses [NONE_ID]
  function passes(q: EvalQuery, r: RouteResponse): boolean;
  interface Summary {
    accuracyAll: number; accuracyLookalike: number; byCategory: Record<Category, number>;
    fiveRunAgreement: number; p50Ms: number; p95Ms: number;
    confusedPairs: Array<{ expected: string; got: string; count: number }>;
    fallbackCount: number;
  }
  ```

- [ ] **Step 1: Write the failing tests for the scoring rules**
  ```ts
  test('clear and lookalike pass only on the exact top pick', ...)
  test('compound passes when the top pick is any label', ...)
  test('vague passes when a label is in the top three', ...)
  test('none passes on the none pick', ...)
  test('none passes when the outcome is did_you_mean', ...)   // below the gate
  test('a fallback response never passes', ...)               // source 'fallback' is a failed measurement
  ```
- [ ] **Step 2:** Run. Expected: FAIL. Implement `passes`. Run. Expected: PASS.
- [ ] **Step 3:** Write the 300 queries with a fresh subagent that is given only agent ids and names, never the descriptions. Mix: 120 clear, 90 lookalike, 30 compound, 40 vague, 20 none. Queries read like real customers: typos, fragments, no banking jargon. Then label them.
- [ ] **Step 4:** Implement `eval/run.ts`: each query runs five times through `routeQuery`, at most four requests in flight, results written to `eval/results/<date>.json`, and the `Summary` printed as a table. Scoring uses the first run; agreement is the share of queries where all five runs give the same top pick.
- [ ] **Step 5:** Run `npm run eval`. Commit the queries, the script, and the results file.
- [ ] **Step 6: Checkpoint. Compare against the bar and stop for Gabe.**

  | Measure | Bar |
  |---------|-----|
  | Top-pick accuracy, all queries | 90% or better |
  | Top-pick accuracy, look-alikes | 80% or better |
  | Five-run agreement | 98% or better |
  | p50 latency | 200 ms or less |
  | p95 latency | 500 ms or less |

  Report the table, the ten most confused pairs, and a sample of 30 labelled queries for Gabe to spot-check. If a confused pair traces to a vague description, fix the description and rerun once. Do not edit queries to raise the number. If an accuracy bar is still missed, stop: the shortlist approach is a new design decision, not part of this plan. If a latency bar is missed, carry on; the UI shows what was measured.
- [ ] **Step 7:** Set `DEFAULT_THRESHOLDS` from the results (the confidence value that best separates right picks from wrong ones) and commit with the reasoning in the message.

---

### Task 7: The page

Load the `frontend-design:frontend-design` skill before starting. Follow [reference-style.webp](../specs/reference-style.webp) for layout and feel.

**Files:**
- Create: `src/hooks/useLiveRoute.ts`, `src/components/{SearchBar,DecisionPanel,AgentRow,AgentCard}.tsx`, `src/app/agents/[id]/page.tsx`
- Modify: `src/app/page.tsx`, `src/app/layout.tsx` (Geist font, fictional bank name)
- Test: `src/hooks/useLiveRoute.test.ts`

**Interfaces:**
- Consumes: `POST /api/route`, `RouteResponse`, `AGENTS`, `agentById`.
- Produces:
  ```ts
  function useLiveRoute(query: string, pauseMs?: number):   // pauseMs defaults to 250
    { response: RouteResponse | null; pending: boolean };
  ```

- [ ] **Step 1: Write the failing tests** with fake timers and a stubbed fetch:
  ```ts
  test('waits for the typing pause before calling', ...)
  test('a new keystroke aborts the request in flight', ...)
  test('a slow older response never replaces a newer one', ...)
  test('clearing the box returns to the resting state without a call', ...)
  ```
- [ ] **Step 2:** Run. Expected: FAIL. Implement the hook. Run. Expected: PASS.
- [ ] **Step 3:** Build the page: centred headline, one pill-shaped search bar, the decision panel directly under it, then one horizontally scrolling row of agent cards per domain.
- [ ] **Step 4:** Decision panel states, one per `RouteOutcome`:
  - `routed`: chosen agent, confidence, measured latency, the next four probabilities beneath, and "Talk to a person" when `offerHuman`.
  - `did_you_mean`: three candidates as buttons, no automatic navigation.
  - `no_agent`: says no agent fits and offers a person.
  - Any response with `source: 'fallback'` carries a visible "fallback match" label.
- [ ] **Step 5:** When routed, highlight the matching card and scroll its row into view. Cards use type, colour, and an icon per domain. No photographs.
- [ ] **Step 6:** Build the stub page at `/agents/[id]`: name, description, what it would ask next, what it would do, and a plain statement that this is a demonstration. Unknown ids return the not-found page.
- [ ] **Step 7:** Run the app. Check by hand, at desktop and phone widths: "I think someone used my card in Lisbon", "freeze my card and dispute the charge", "what's the weather", an empty box, and fast typing. Screenshot each state.
- [ ] **Step 8:** Commit.

---

### Task 8: Compare mode

**Files:**
- Create: `src/app/api/compare/route.ts`, `src/components/ComparePanel.tsx`
- Modify: `src/app/page.tsx` (toggle), `eval/run.ts` (lab-model consistency on a subset)
- Test: `src/app/api/compare/compare.test.ts`

**Interfaces:**
- Consumes: `routeQuery`, `AGENTS`.
- Produces:
  ```ts
  interface LabPick { agentId: string | null; latencyMs: number; modelId: string }   // null when no tool was called
  interface CompareResponse { jev: RouteResponse; lab: LabPick }
  function labPick(query: string, deps?: { generate?: typeof generateText }): Promise<LabPick>;
  // POST /api/compare  body { query: string }  ->  CompareResponse
  ```

- [ ] **Step 1: Write the failing tests** with an injected `generate`:
  ```ts
  test('every agent is offered as a tool with its description', ...)   // tool count equals AGENTS.length
  test('the called tool name becomes the pick', ...)
  test('no tool call yields a null pick, not an error', ...)
  ```
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement `labPick`: `generateText` with the model from `COMPARE_MODEL` (default `anthropic/claude-haiku-5-5`; confirm the exact id in the Gateway model list), one tool per agent with an empty input schema, tool choice required, one step. Both sides receive the same descriptions and run concurrently.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Build the toggle and the panel: two columns, each with its pick and latency. The compare call fires only on submit. Typing with compare on still shows live Jev routing alone.
- [ ] **Step 6:** Extend `eval/run.ts` with a `--compare` flag: the first 50 queries by id, five runs each through `labPick`, reporting lab accuracy, five-run agreement, and p50 and p95 latency beside Jev's. Run it and commit the results as measured, whichever side they favour.
- [ ] **Step 7:** Commit.

---

### Task 9: Deploy with guard rails

**Files:**
- Modify: `README.md`

- [ ] **Step 1:** Read the current Vercel Firewall rate limiting docs, then add rules: `/api/route` at 60 requests per minute per IP, `/api/compare` at 6 per minute per IP.
- [ ] **Step 2:** Set a spend cap on the AI Gateway key in the Vercel dashboard. Ask Gabe for the amount; this is his account setting to change.
- [ ] **Step 3:** Deploy a preview. Repeat the hand checks from Task 7 Step 7 against the preview URL, and confirm a burst of requests gets rate limited.
- [ ] **Step 4:** Write the README: what the demo shows, the measured numbers from `eval/results`, how to run the eval, and the known weak spots (compound requests, injected text, early-access model).
- [ ] **Step 5:** Commit. Promote to production only when Gabe says so.
