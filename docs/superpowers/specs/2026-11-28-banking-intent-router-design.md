# Banking Intent Router: Design

Date: 2026-11-28
Status: awaiting approval

## Intent

Show that one search bar can sit in front of roughly 200 agents and send a person to the right one in about 100ms, the same way every time. The router is Jev, TypeSafe AI's hosted decision model, called through Vercel's AI Gateway.

The why: companies are heading toward hundreds of agents behind one entry point. Having a general model read every agent description and pick one is slow and inconsistent. A decision model that returns a typed choice with probabilities is fast, cheap, and inspectable. The demo has to make that difference visible in seconds to someone who has never heard of Jev.

## Goals

- A front page that is only a search bar. Type an intent, see the chosen agent almost immediately.
- Roughly 200 believable banking agents, including deliberate look-alikes (lost card, freeze card, dispute a charge, duplicate charge).
- The decision is visible: chosen agent, confidence, runner-up probabilities, measured latency.
- A measured accuracy and latency number from a labelled test set, so every claim in the demo is ours and not the vendor's.

## Non-goals

- Agents that do real banking work. Every agent is a stub that shows what it would do.
- Accounts, sign-in, real customer data, or any connection to a real bank.
- Fine-tuning. Jev's weights are not released and no customization was found in its docs.
- Shortlisting or two-stage routing. These are held back until the test set shows the flat approach needs them.

## Anti-goals

- Claiming "milliseconds". The vendor's own range is 70 to 500ms. The UI shows the measured number.
- Looking like a real bank. The bank is fictional, with its own name and no borrowed branding.
- A decorative demo. If the probabilities and latency shown are not the real values from the real call, the demo has failed.

## Constraints

- Jev is hosted only. One `Choice` question holds up to 255 options, so 200 agents fit in one call.
- Known weak spots: compound requests split confidence, unrelated context lowers accuracy, there is no built-in defence against injected text, and a failed call fails the request unless we handle it.
- Deployed on the owner's Vercel account, with Jev reached through AI Gateway.
- Empty project folder today. No existing code to match.

## Approaches

1. **Flat (chosen).** One `Choice` over all agents per query, plus one yes/no question for "needs a human". Simplest, one call. Risk: look-alike agents may blur at this size.
2. **Shortlist then Jev.** A local match narrows 200 to about 8, then Jev picks. Likely more accurate on look-alikes, but a missed shortlist is a wrong route, and it is more to build.
3. **Two-stage.** Jev picks a domain, then an agent inside it. Doubles latency, which undercuts the point. Dropped.

Gabe picked flat, with measurement first. Approach 2 is the fallback if the test set shows confusion between look-alikes.

## What gets built

### The agent registry

One typed source of truth for every agent: id, name, one-line description written for the router, domain (cards, payments, disputes, accounts, lending, investing, fraud, business banking, support, settings), and what the stub shows. The router's option map and the UI's cards are both derived from it, so they cannot drift apart.

### The route call

A server endpoint takes the query text and makes one Jev call with two questions:

- `agent`: a `Choice` over the full registry.
- `needs_human`: a yes/no probability.

It returns the pick, confidence, the top five probabilities, the yes/no reading, and the measured round-trip time. Only the query text is sent, with no extra context, because noise lowers accuracy.

### What the code does with the answer

- Confidence above the gate: go straight to the agent.
- Confidence below the gate: show the top three as "did you mean", and route nowhere on our own.
- `needs_human` high: offer a person alongside the agent.
- Jev call fails or times out: fall back to a local keyword match over the registry, and label the result as a fallback in the UI.

The gate values start as guesses and are set from the test set results.

### The page

```
  [logo]  Fictional Bank                         [settings]

              Banking, by describing it.

      [ I think someone used my card in Lisbon      ] [Go]

      -> Card Fraud Report        0.91    84ms
         Dispute a Charge         0.05
         Freeze Card              0.03

   Cards        [agent] [agent] [agent] [agent] ->
   Payments     [agent] [agent] [agent] [agent] ->
   Disputes     [agent] [agent] [agent] [agent] ->
```

The visual language follows a reference screenshot supplied during design, which is not included in this repo: centred headline, one pill-shaped search bar, rows of rounded cards below. Rows are agents grouped by domain. Routing happens as the person types, after a short pause, with earlier requests cancelled. The matching card highlights and its row scrolls into view, so the person sees the system find the agent among all the others.

Selecting an agent opens its stub: what it is, what it would ask next, what it would do.

### Compare mode

A toggle that runs the same query two ways at once: Jev, and a general lab model given the same 200 agents as tools. Both results show side by side with pick and latency. This is the part that makes the argument on its own, and the part that puts lab models in the picture as the agents Jev routes to.

### The test set

About 300 labelled banking queries: clear ones, look-alikes, compound requests, vague ones, and a few that belong to no agent. A script runs them through the route call and reports accuracy, the most confused agent pairs, and p50 and p95 latency. The result decides the gate values and whether Approach 2 is needed.

**Who writes it.** The queries are written from the agent names only, without sight of the router descriptions, so the wording is not tuned to match. Gabe spot-checks a sample of the labels before the number is quoted anywhere.

**Scoring rules.**

- Clear and look-alike queries: pass only if the top pick is the label.
- Compound requests: labelled with every agent that applies. Pass if the top pick is any of them.
- Vague queries: pass if the label is in the top three shown as "did you mean".
- No-agent queries: the registry carries an explicit "none of these" option. Pass if that is the pick, or if confidence falls below the gate.

**Consistency.** Each query runs five times. The script reports how often all five runs agree. Compare mode's lab model gets the same treatment on a 50-query subset, so "the same way every time" is a measured claim.

**The bar.** Latency is the server's round trip to Jev, not including the typing pause.

| Measure | Bar |
|---------|-----|
| Top-pick accuracy, all queries | 90% or better |
| Top-pick accuracy, look-alikes | 80% or better |
| Five-run agreement | 98% or better |
| p50 latency | 200ms or less |
| p95 latency | 500ms or less |

Missing an accuracy bar means building Approach 2 before the demo is shown. Missing a latency bar means the demo's headline number changes to what was measured.

## Calls made by the designer, not by Gabe

- **Stack:** Next.js with TypeScript and Tailwind, AI SDK 7 with `experimental_evaluate` through AI Gateway. Chosen because it matches Gabe's stated preferences and the Vercel deployment.
- **Agents are stubs.** The proof is the routing, and real agents would multiply the scope.
- **Route as you type** instead of on submit. It is the more convincing experience and the cost per call is negligible.
- **Compare mode is included.** It is cuttable without touching anything else.
- **Fictional bank** with its own name, chosen at build time.
- **Card visuals** use type, colour, and iconography per domain, with no stock photography.
- **`needs_human` means** the person asked for a human outright, or the message shows distress or vulnerability, such as a bereavement or fraud in progress. The UI offers a "Talk to a person" stub beside the agent.
- **The bar** in the test set section. The numbers are a starting position for Gabe to correct.
- **First build step is a single live Jev call** through AI Gateway from the Vercel account. If the Gateway does not expose Jev there, the route calls TypeSafe directly with its own API key. No mock stands in for the model at any point.
- **Public URL with guard rails:** per-visitor rate limiting on the route call, compare mode runs only on submit and never while typing, and a spend cap on the Gateway key.
- **Injected text:** the query is length-capped and sent as data only. Since every agent is a stub, a wrong route caused by injected text can do no harm in this demo.

## Left to the builder

- Exact agent list and descriptions, within the domains above.
- Gate thresholds, set from test results.
- Debounce timing, animation, and the card treatment.
- Which lab model compare mode uses.
- Whether the test set needs a second pass after the first results.

## Open risks

- Flat routing over 200 look-alike-heavy options may not be accurate enough. The test set exists to find this out early.
- Compare mode could show the lab model winning on accuracy for hard queries. That is a real finding and should be shown as is.
- Jev is in early access. Access through AI Gateway needs confirming on the account before build starts.
