# Working in this repo

Guidance for coding agents and for people contributing. Read the [README](README.md) first for what this is and what was measured.

## What this is

San Sebastian is a fictional bank. Its search bar routes a typed request to one of 210 stub agents with a single call to TypeSafe Jev through Vercel AI Gateway. Its gallery and service walkthroughs use checked-in content. The benchmark measures the router.

## Layout

```
src/agents/                 Registry, types, and service definitions in domains/.
src/router/                 Model calls, confidence gate, fallback, and comparison.
src/hooks/                  Search and comparison behaviour.
src/app/page.tsx            Builds the gallery groups from the registry.
src/app/agents/[id]/        Generates each agent page and its title.
src/components/             Search, gallery cards, photos, and AgentWalkthrough.
src/app/api/                Live route and compare endpoints.
public/images/agents/       Service photos, grouped by domain.
eval/                       Test queries, scoring rules, runner, and saved results.
scripts/smoke.mts           One live router call.
docs/superpowers/           Original design and implementation plan.
```

## Commands

| Command | Use | Costs money |
|---------|-----|-------------|
| `npm test` | Unit tests. Run after every change. | No |
| `npx tsc --noEmit` | Typecheck. | No |
| `npm run lint` | Lint. | No |
| `npm run build` | Build the site and generate the agent pages. | No |
| `npm run eval -- --rescore` | Re-score saved results. | No |
| `npm run smoke` | One live router call. | 1 call |
| `npm run eval` | 1,500 live router calls. | Yes |
| `npm run eval -- --compare` | 250 general model calls with 211 tools each. | Yes |

Do not run the paid commands without asking the person you are working for. The same goes for submitting the compare form on a running page. Typing a request in the search bar also calls the live router. You can test the gallery and walkthroughs by opening a card directly.

## Update an agent

The walkthrough release at `58b7109` contained 210 agents in 10 domains. Each had a distinct card description and photo. Of the 422 sample answers, 102 linked to another service. For current counts, read `AGENTS` and each agent's `examples` array.

Edit the existing row in `src/agents/domains/<domain>.ts`. Its fields, in order, are `id`, `name`, `description`, `asksNext`, `wouldDo`, `cardDescription`, and `examples`. [Registry types](src/agents/types.ts)

| Field | How the site uses it |
|-------|----------------------|
| `id`, `name` | The ID identifies the page, photo, and service links. The name appears on the card and in the page title. |
| `description` | The decision model reads this as a choice. The detail page also displays it under **Example request**. A change here can affect the benchmark. |
| `asksNext`, `wouldDo` | The stub supplies the walkthrough question and the text under **What this agent does**. |
| `cardDescription` | Write a short, distinct description of the task. The gallery and detail page both display it. |
| `examples` | Supply at least two distinct tuples of `[reply, nextStep, nextAgentId?]`. Each reply answers the question. Each next step explains what the agent would do for that reply. An optional ID links to a different agent in the registry. |

The gallery sends only the ID, name, domain, and card description to `RouterHome`. The detail page renders the walkthrough on the server. Keep the first sample open on first load. Group the native `<details>` controls by agent and give each question an agent-specific ID so its accessible label survives navigation. **Browse cards**, for example, returns to `/#domain-cards`. [Walkthrough component](src/components/AgentWalkthrough.tsx)

## Brand, photos, and motion

- Use the name in `src/brand.ts`. The header and browser tab use the amber S in `src/app/icon.png` and `src/app/favicon.ico`. The shared palette in `src/app/globals.css` uses ink (`#14161A`), paper (`#FFFFFF`), and signal amber (`#F2B100`). [Icon brief](docs/bank-icon-prompt.txt)
- Save a distinct 560 by 840 pixel WebP at `public/images/agents/<domain>/<id>.webp`. `AgentPhoto` uses it on both views. Use natural light and one recognisable banking task. Place the subject in the upper half and leave the lower third clear for the caption. Match the scene prompt to the photo path. [Photography guide](docs/card-photography.md) · [Scene prompts](docs/card-photo-prompts.json)
- A shared observer plays each card entrance once. Hover and keyboard focus zoom the photo. Apply these effects and smooth row scrolling when `prefers-reduced-motion` is `no-preference`. Give only the card in the gallery row the `agent-card-<id>` scroll target. A second copy appears below the search result. [Card motion](src/components/agent-photo.css)

## Verify a release

The GitHub release branch is `main`. For a production release, publish the tested commit to the linked `banking-intent-router` Vercel project with `vercel deploy --prod`. Once Vercel reports the deployment ready, check the public URL. [Production gallery](https://banking-intent-router.vercel.app/)

For a check that uses no model calls, open **Replace a Damaged Card**. Use the keyboard to switch from the chip example to the missing-card example. Follow **Report a Lost Card**, then **Browse cards** to return to the gallery. For a full check, use the registry to verify each `/agents/<id>` page, its sample answers and service links, and its photo. [Published walkthrough](https://banking-intent-router.vercel.app/agents/replace_damaged_card)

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
- San Sebastian is fictional. Do not borrow a real bank's name or branding.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
