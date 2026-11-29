# One search bar, 210 agents

**97.3% routing accuracy across 210 agents. One call. A median of 204 ms.**

San Sebastian is a fictional bank. Type what you need into its search bar. A decision model selects from 210 banking agents in a single call. The page shows its answer while you type. Each agent demonstrates a banking task using sample replies. All payments and account changes are examples. [Open the live demo](https://banking-intent-router.vercel.app/)

## Explore the agent cards

Browse the gallery by category, from Cards and Payments to Fraud and Support. Each card has its own portrait photo and a short description. The photo for **Report a Lost Card** shows an empty wallet. The photo for **Freeze a Card** shows a card in a block of ice. The bank uses an amber S on a dark tile in the header and browser tab. [Card photography guide](docs/card-photography.md)

Select **Open agent** on **Replace a Damaged Card**. The first sample answer shows how a failed chip leads to a replacement with the same card number. Follow **Card Delivery Status** to see how to track it. The missing-card answer links to **Report a Lost Card**. **Browse cards** takes you back to the Cards row. Browsing and opening sample answers make no model calls. [Try the damaged-card walkthrough](https://banking-intent-router.vercel.app/agents/replace_damaged_card)

Each caption rises once as its card enters view. The photo zooms slightly on hover or keyboard focus. Turn on reduced motion in your device settings to keep the cards still as you browse.

## The idea

Products are heading toward hundreds of agents behind one entry point. The usual way to pick one is to hand a general model every agent as a tool and let it choose. That works, and it is slow: the model reads every tool description before it answers.

A decision model does a narrower job. It does not write text. You give it the request and a fixed list of options, and it returns a pick with a probability for each option. Code then decides what to do with that answer.

This repo tests whether that is good enough to sit in front of a couple of hundred agents, using [Jev](https://typesafe.ai/) from TypeSafe AI through Vercel AI Gateway.

## What happened

I built it, had 300 test queries written without sight of how the agents were described to the router, and measured it. 1,500 live calls.

| Measure | Result | Bar I set beforehand | |
|---------|--------|----------------------|---|
| Routing accuracy, all queries | 97.3% | 90% or better | met |
| Routing accuracy, look-alikes | 98.9% | 80% or better | met |
| Same answer across five runs | 97.0% | 98% or better | missed |
| p50 latency | 204 ms | 200 ms or less | missed by 4 ms |
| p95 latency | 404 ms | 500 ms or less | met |

Then I ran 50 of the same queries through Claude Haiku 5.5 with all 211 options offered as tools.

| Measure | Jev | Claude Haiku 5.5 with tools |
|---------|-----|-----------------------------|
| Top-pick accuracy | 96% | 94% |
| Same answer across five runs | 98% | 100% |
| p50 latency | 210 ms | 701 ms |
| p95 latency | 374 ms | 1,322 ms |

Four things I took from it:

1. **Flat routing holds at this size.** One choice over 210 agents, with no shortlist and no two-stage lookup, cleared the bar. Look-alikes such as lost card, frozen card, card fraud, and disputed charge were among the strongest categories, not the weakest.
2. **The win is speed.** About 3.3 times faster at the median, with accuracy too close to separate on 50 queries.
3. **The general model was not less consistent.** I expected it to be. It gave the same pick on every repeat, and Jev did not. If you are pitching decision models as the deterministic option, this data does not back you.
4. **It is not milliseconds.** A fifth of a second is fast enough to route while someone types. It is not instant, and it has slow spells: 7 of 1,500 calls failed, most likely on the 1.5 second cutoff.

The full breakdown, including what I got wrong the first time I scored it, is in [Measured results](#measured-results).

## Set it up

Use Node 22 or later. From the project folder, install the dependencies and start the local site.

```bash
npm install
npm run dev
```

You can browse the gallery and open every walkthrough with no Gateway credentials. [Open the local site](http://localhost:3000/)

For live routing and model comparisons, use a Vercel account with an AI Gateway credit balance. Choose one of these ways to give the server a credential.

**With the Vercel CLI.** Link the folder to a Vercel project and pull a short-lived token:

```bash
vercel link
```

```bash
vercel env pull .env.local
```

The token expires after a few hours. Run the pull again when calls start failing.

**With an API key.** Create an AI Gateway API key in the Vercel dashboard and put it in `.env.local`:

```bash
echo "AI_GATEWAY_API_KEY=your_key_here" > .env.local
```

Restart the local server after you change `.env.local`. If the page shows "Keyword match, router unavailable", check the credential and the Gateway credit balance.

## Test it out

### Try live routing

Type a request and pause to see the result. A confident match shows its card below the answer and brings it into view in its gallery row. Press Enter to open the agent. If the router offers several services, choose the one you mean.

| Type this | What should happen |
|-----------|--------------------|
| `I think someone used my card in Lisbon` | Routes to Report Card Fraud and offers a person |
| `i lost my card` | Routes to Report a Lost Card, not Freeze a Card |
| `transfer money` | Unsure: asks whether you mean your own accounts or another person |
| `freeze my card and dispute the charge` | Unsure: two requests in one |
| `what's the weather` | Says no agent handles that |

Tick "Race it against a general model" and press Enter to compare both models. The comparison appears between the answer and the matched card. Each comparison makes paid model calls.

### The checks

| Command | What it does | Calls a model |
|---------|--------------|---------------|
| `npm test` | Check routing, scoring, card photos and text, motion, walkthrough examples, and service links | No |
| `npm run lint` | Check the source with ESLint | No |
| `npx tsc --noEmit` | Check TypeScript types | No |
| `npm run build` | Build the site and generate the agent pages | No |
| `npm run eval -- --rescore` | Re-scores my saved results and reprints both tables above | No |
| `npm run smoke` | One live router call, printed in full | 1 call |
| `npm run eval` | All 300 queries, five runs each, scored against the bar | 1,500 calls |
| `npm run eval -- --compare` | 50 queries, five runs each, through the general model | 250 calls with 211 tools each |

Start with `npm test` and `npm run eval -- --rescore`. Both are free and need no credential.

To preview a production build locally, run `npm run build`, then `npm start`.

## How a query is routed

1. `src/agents/registry.ts` holds every agent. The router's options and the cards on the page both come from it, so they cannot drift apart.
2. `src/router/decide.ts` makes one call with two questions: a choice over all agents plus "none of these", and a yes or no for "does this person need a human".
3. `src/router/gate.ts` turns the answer into an outcome:
   - confident pick: go to the agent
   - unsure: show the top three and route nowhere
   - confident "none of these": say no agent fits and offer a person
4. If the call fails, `src/router/fallback.ts` does a keyword match. The page labels it as such and never shows a latency for it.

The confidence gate is 0.6. The "needs a human" gate is 0.7.

## Make it yours

The banking domain is replaceable. The router knows nothing about banks.

- **Edit an agent.** Use its row in `src/agents/domains/`. Write `description` in the customer's words so the model can tell similar agents apart. Write `cardDescription` for the person browsing the gallery. Each walkthrough reply has its own next step and can link to another service by ID. The gallery card and the detail page use the same local photo. The registry allows up to 254 choices, including `none_of_these`. [Agent authoring guide](AGENTS.md#update-an-agent)
- **Write your own test set.** `eval/queries.jsonl` is one JSON object per line. Have the queries written from the agent names alone, without sight of the descriptions. If the same pass writes both, the accuracy number is circular.
- **Measure before you tune.** Run `npm run eval`, read the confused pairs it prints, and fix descriptions that are vague. Do not edit queries to raise the number.

## Measured results

Measured on 2026-11-28 from a laptop through Vercel AI Gateway. Full data is in `eval/results/`.

**How accuracy is scored.** Clear, look-alike, and compound queries pass only when the top pick is a labelled agent. A vague query also passes when the router says it is unsure and a labelled agent is among the choices it shows. A query no agent covers passes on "none of these". Scored on the top pick alone for every category, accuracy is 95.3%, and the gap is entirely vague queries: 72.5% strict against 87.5% with the rule above.

I first reported 98.7% and called it top-pick accuracy. It was neither: my scoring passed vague queries where the router confidently did the wrong thing, such as telling someone who typed "help" that no agent fits. An independent review caught it. The figures here are the corrected ones.

What sits behind the numbers:

- **7 of 1,500 calls failed** and fell back to keywords, in two short bursts. The cause was not recorded. The router gives up after 1.5 seconds and the slowest successful call took 1,457 ms, so timeouts during a slow spell are the likely cause, and rate limiting is not ruled out. The harness now records the reason for any future failure. A failed call counts as wrong and as a disagreement, and is left out of the latency figures.
- **Latency is capped by that cutoff.** No call slower than 1.5 seconds can appear in the latency figures, so the tail is understated.
- **Disagreements.** Nine queries did not give the same pick on all five runs: five vague, two compound, and two look-alikes. Both look-alikes disagreed only because one of their five calls failed. Among successful calls, every clear and look-alike query gave the same pick every time, and agreement is 98.0%.
- **The gate.** At 0.6, 256 of the 280 real requests route straight to an agent and 98.4% of those are right. Two more, the one-word requests "help" and "statement", were confidently told no agent fits. Raising the gate to 0.9 leaves no wrong confident outcome in this set and sends more requests to "which did you mean".
- **By category:** clear 99.2%, look-alike 98.9%, compound 96.7%, vague 87.5%, no-agent 100%.
- **The comparison is not perfectly even.** The Jev calls ran four at a time and the general model calls ran one at a time. The general model also had a 20 second cutoff against 1.5 seconds.
- **Not recorded:** a later burst of 80 calls at eight in flight had no failures and a median near 300 ms. That run was not saved, so treat it as an observation.

## Known weak spots

- **Compound requests.** "Freeze my card and dispute the charge" splits the probability between two agents and usually lands as "which did you mean".
- **One-word requests.** "help" and "statement" were confidently rejected. Short inputs are where the router is least reliable.
- **Injected text.** The router has no defence against instructions hidden in a query. Queries are capped at 280 characters and every agent is a stub, so a wrong route does no harm here. A real deployment needs screening first.
- **Early access.** Jev is new and hosted only. If it is down, routing falls back to keywords.
- **Confidence.** The figure shown is the probability of the chosen agent. The AI SDK returns a distribution and no separate confidence value.
- **A small test set.** 300 queries, written by a model, labelled once. The labels have not all been checked by a person.

## Design notes

How this was specified and planned, including the decisions that changed along the way:

- [Design](docs/superpowers/specs/2026-11-28-banking-intent-router-design.md)
- [Implementation plan](docs/superpowers/plans/2026-11-28-banking-intent-router.md)
- [Card photography](docs/card-photography.md)

## Licence

[MIT](LICENSE). Use it, change it, ship it. The test queries and saved results in `eval/` are covered too.

Built by Gabriel Rojas at Nagomi Studio.
