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

Measured on 2026-11-28 from a laptop through Vercel AI Gateway: 300 labelled queries, five runs each, 1,500 calls. Full data is in `eval/results/`, and `npm run eval -- --rescore` reproduces every figure in the two tables from it without calling a model.

| Measure | Result | Bar | |
|---------|--------|-----|---|
| Routing accuracy, all queries | 97.3% | 90% or better | met |
| Routing accuracy, look-alikes | 98.9% | 80% or better | met |
| Same answer across five runs | 97.0% | 98% or better | missed |
| p50 latency | 204 ms | 200 ms or less | missed by 4 ms |
| p95 latency | 404 ms | 500 ms or less | met |

**How accuracy is scored.** Clear, look-alike, and compound queries pass only when the top pick is a labelled agent. A vague query also passes when the router says it is unsure and a labelled agent is among the choices it shows. A query no agent covers passes on "none of these". Scored on the top pick alone for every category, accuracy is 95.3%, and the gap is entirely vague queries: 72.5% strict against 87.5% with the rule above.

What sits behind those numbers:

- **7 of 1,500 calls failed** and fell back to keywords, in two short bursts. The cause was not recorded. The router gives up after 1.5 seconds and the slowest successful call took 1,457 ms, so timeouts during a slow spell are the likely cause, and rate limiting is not ruled out. The harness now records the reason for any future failure. A failed call counts as wrong and as a disagreement above, and is left out of the latency figures.
- **Latency is capped by that cutoff.** No call slower than 1.5 seconds can appear in the latency figures, so the tail is understated.
- **Disagreements.** Nine queries did not give the same pick on all five runs: five vague, two compound, and two look-alikes. Both look-alikes disagreed only because one of their five calls failed. Among successful calls, every clear and look-alike query gave the same pick every time, and agreement is 98.0%.
- **The gate.** At the 0.6 gate, 256 of the 280 real requests route straight to an agent and 98.4% of those are right. Two more, the one-word requests "help" and "statement", were confidently told no agent fits. Raising the gate to 0.9 leaves no wrong confident outcome in this set and sends more requests to "which did you mean". The gate stays at 0.6.
- **By category:** clear 99.2%, look-alike 98.9%, compound 96.7%, vague 87.5%, no-agent 100%.
- **Not recorded:** a later burst of 80 calls at eight in flight had no failures and a median near 300 ms. That run was not saved, so treat it as an observation.

### Against a general model

The same 50 queries, spread across all categories, went to Claude Haiku 5.5 with every agent offered as a tool and one tool call forced. Scoring here is strict top pick for both sides.

| Measure | Jev | Claude Haiku 5.5 with 211 tools |
|---------|-----|---------------------------------|
| Top-pick accuracy | 96% | 94% |
| Same answer across five runs | 98% | 100% |
| p50 latency | 210 ms | 701 ms |
| p95 latency | 374 ms | 1,322 ms |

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
| `npm run eval -- --rescore` | Re-scores the saved results with no model calls |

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
