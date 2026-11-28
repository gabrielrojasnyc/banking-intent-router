# Fennick: one search bar, 210 agents

A demonstration of intent routing. A person types what they need at a fictional bank, and a single decision call sends them to one of 210 agents while they are still typing.

The router is [Jev](https://typesafe.ai/), TypeSafe AI's decision model, reached through Vercel AI Gateway. It does not write text. It is given the query and every agent as an option, and returns a pick with a probability for each option. Code then decides what to do with that answer.

Fennick is not a real bank and every agent is a stand-in. Nothing here moves money.

## How a query is routed

1. `src/agents/registry.ts` holds every agent. The router's options and the cards on the page both come from it.
2. `src/router/decide.ts` makes one call: a choice over all agents plus "none of these", and a yes/no for "does this person need a human".
3. `src/router/gate.ts` turns the answer into an outcome:
   - confident pick: go to the agent
   - unsure: show the top three and route nowhere
   - confident "none of these": say no agent fits and offer a person
4. If the call fails, `src/router/fallback.ts` does a keyword match. The page labels it as such and never shows a latency for it.

## Measured results

Measured on 2026-11-28 from a laptop through Vercel AI Gateway: 300 labelled queries, five runs each, 1,500 calls. Full data is in `eval/results/`.

| Measure | Result | Bar | |
|---------|--------|-----|---|
| Top-pick accuracy, all queries | 98.7% | 90% or better | met |
| Top-pick accuracy, look-alikes | 98.9% | 80% or better | met |
| Same answer across five runs | 97.0% | 98% or better | missed |
| p50 latency | 204 ms | 200 ms or less | missed |
| p95 latency | 404 ms | 500 ms or less | met |

What sits behind those numbers:

- **7 of 1,500 calls failed** and fell back to keywords. They came in two short bursts and could not be reproduced in a later burst of 80 calls. A fallback counts as a wrong answer and as a disagreement in the table above. Leaving the failed calls out, agreement is 98.0% and accuracy is 99.0%.
- **Every disagreement was on a compound or vague query.** All 210 clear and look-alike queries gave the same pick on all five runs.
- **Latency depends on load.** At four calls in flight the median was 204 ms. At eight it was about 300 ms. The slowest successful call took 1,457 ms.
- **The gate.** At the 0.6 gate, 92% of real requests route straight to an agent and 97.7% of those are right. Raising the gate to 0.9 routes 81% with no wrong routes in this set. The gate stays at 0.6.
- **By category:** clear 99.2%, look-alike 98.9%, compound 96.7%, vague 97.5%, no-agent 100%.

### Against a general model

The same 50 queries, spread across all categories, went to Claude Haiku 5.5 with every agent offered as a tool and one tool call forced. Scoring here is strict top pick for both sides.

| Measure | Jev | Claude Haiku 5.5 with 211 tools |
|---------|-----|---------------------------------|
| Top-pick accuracy | 96% | 94% |
| Same answer across five runs | 98% | 100% |
| p50 latency | 210 ms | 701 ms |
| p95 latency | 358 ms | 1,322 ms |

The general model was not less consistent. It gave the same pick on every repeat. The measured difference is speed, about 3.3 times faster at the median, with accuracy close enough that 50 queries cannot separate them. The Jev calls ran four at a time and the general model calls ran one at a time, so the latency gap is, if anything, understated.

## Running it

```bash
npm install
vercel env pull .env.local
npm run dev
```

The Vercel team needs an AI Gateway credit balance, or every call is refused and the page shows keyword matches only.

| Command | What it does |
|---------|--------------|
| `npm test` | Unit tests for the registry, gate, fallback, routing, scoring, and typing behaviour |
| `npm run smoke` | One live router call, printed in full |
| `npm run eval` | 300 labelled queries, five runs each, scored against the bar |
| `npm run eval -- --compare` | 50 of those queries through a general model with every agent as a tool |

## The test set

`eval/queries.jsonl` holds 300 queries: 120 clear, 90 look-alike, 30 compound, 40 vague, and 20 that no agent covers. They were written from agent names alone, without sight of the descriptions the router reads, so the wording is not tuned to match.

## Known weak spots

- **Compound requests.** "Freeze my card and dispute the charge" splits the probability between two agents and usually lands as "did you mean".
- **Injected text.** The router has no defence against instructions hidden in a query. Queries are capped at 280 characters and every agent is a stub, so a wrong route does no harm here. A real deployment would need screening first.
- **Early access.** Jev is new and hosted only. If it is down, routing falls back to keywords.
- **Confidence.** The figure shown is the probability of the chosen agent, since the AI SDK returns a distribution but no separate confidence value.

## Design and plan

- [Design](docs/superpowers/specs/2026-11-28-banking-intent-router-design.md)
- [Implementation plan](docs/superpowers/plans/2026-11-28-banking-intent-router.md)
