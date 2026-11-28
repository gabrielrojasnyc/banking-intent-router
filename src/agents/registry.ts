import { accounts } from "./domains/accounts";
import { business } from "./domains/business";
import { cards } from "./domains/cards";
import { disputes } from "./domains/disputes";
import { fraud } from "./domains/fraud";
import { investing } from "./domains/investing";
import { lending } from "./domains/lending";
import { payments } from "./domains/payments";
import { settings } from "./domains/settings";
import { support } from "./domains/support";
import { NONE_DESCRIPTION, NONE_ID, type Agent } from "./types";

export const AGENTS: readonly Agent[] = [
  ...cards,
  ...payments,
  ...disputes,
  ...accounts,
  ...lending,
  ...investing,
  ...fraud,
  ...business,
  ...support,
  ...settings,
];

const agentsById = new Map(AGENTS.map((agent) => [agent.id, agent]));

export function agentById(id: string): Agent | undefined {
  return agentsById.get(id);
}

/** Every routable agent plus the none option, as Jev choice criteria. */
export function choiceCriteria(): Record<string, string> {
  const criteria: Record<string, string> = {};
  for (const agent of AGENTS) criteria[agent.id] = agent.description;
  criteria[NONE_ID] = NONE_DESCRIPTION;
  return criteria;
}
