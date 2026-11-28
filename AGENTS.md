# Working in this repo

Guidance for coding agents and for people contributing. Read the [README](README.md) first for what this is and what was measured.

## What this is

A demonstration of intent routing. One search bar sends a typed request to one of 210 stub agents at a fictional bank, using a single call to a decision model (TypeSafe Jev through Vercel AI Gateway). The point of the repo is the measurement, so the rules below protect the numbers before they protect the code.

## Layout

```
src/agents/          The registry. One file per domain in domains/.
src/router/          decide (the model call), gate, fallback, route, compare, labPick.
src/hooks/           Typing and compare behaviour, framework-free and tested.
src/components/      The page.
src/app/api/         Two endpoints: route and compare.
eval/                Test queries, scoring rules, the runner, saved results.
scripts/smoke.mts    One live call.
docs/superpowers/    The design and the implementation plan.
```

## Commands

| Command | Use | Costs money |
|---------|-----|-------------|
| `npm test` | Unit tests. Run after every change. | No |
| `npx tsc --noEmit` | Typecheck. | No |
| `npm run lint` | Lint. | No |
| `npm run eval -- --rescore` | Re-score saved results. | No |
| `npm run smoke` | One live router call. | 1 call |
| `npm run eval` | 1,500 live router calls. | Yes |
| `npm run eval -- --compare` | 250 general model calls with 211 tools each. | Yes |

Do not run the paid commands without asking the person you are working for. The same goes for submitting the compare form on a running page.

## Rules that protect the numbers

- **Never edit `eval/queries.jsonl` to raise accuracy.** If a label is wrong, say so and let a person decide. Fixing a vague agent description is allowed; record that you did.
- **Never write a number in the README that `npm run eval -- --rescore` cannot reproduce.** If you observe something and did not save it, call it an observation.
- **Changing a scoring rule in `eval/score.ts` changes every reported figure.** Rescore, update the README tables in the same change, and say what moved.
- **A fallback is a failed measurement.** It counts as wrong, counts as a disagreement, and is left out of latency. Keep it that way.
- **No mock stands in for the model outside unit tests.** Every figure on the page comes from a real call.
- **Report a result that hurts the story.** The comparison showed the general model was more consistent than the decision model. That finding stays in the README.

## Rules that protect the code

- **The registry is the single source of truth.** The router's options and the page's cards both derive from `src/agents/registry.ts`. Do not hand-write an agent list anywhere else.
- **Registry size stays between 180 and 254**, including "none of these". One choice holds 255 options. A test enforces this.
- **Only the query text goes to the router.** No extra context. Noise lowers accuracy.
- **Guard paid calls on the server.** `/api/compare` must return before calling any model when the query is empty, and must pass the request's abort signal through.
- **A response only counts while it answers what is in the search box.** The page compares `response.query` with the normalised input before acting on it. Do not act on a stale answer.
- **A fallback never routes on its own** and never shows a latency.
- **Test first.** Write the failing test, watch it fail, then write the code. Keep logic in framework-free modules so it can be tested without a browser.
- **Small, focused changes.** Do not restyle or refactor what you were not asked to touch.

## Writing

- Do not claim "milliseconds". Show the measured figure.
- No em dashes and no double dashes in copy, docs, or commit messages.
- Commit messages explain why, not what.
- San Sebastioan is fictional. Do not borrow a real bank's name or branding.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
