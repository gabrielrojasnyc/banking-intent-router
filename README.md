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

Not measured yet. The numbers go here once `npm run eval` has run against the live router. Until then, no accuracy or speed claim about this demo is backed by data.

The bar the demo is held to:

| Measure | Bar |
|---------|-----|
| Top-pick accuracy, all queries | 90% or better |
| Top-pick accuracy, look-alikes | 80% or better |
| Same answer across five runs | 98% or better |
| p50 latency | 200 ms or less |
| p95 latency | 500 ms or less |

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
