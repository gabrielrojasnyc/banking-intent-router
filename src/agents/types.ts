export const DOMAINS = [
  'cards',
  'payments',
  'disputes',
  'accounts',
  'lending',
  'investing',
  'fraud',
  'business',
  'support',
  'settings',
] as const;

export type Domain = (typeof DOMAINS)[number];

export interface Agent {
  id: string;
  name: string;
  /** Written for the router: what the customer wants, in their words. */
  description: string;
  domain: Domain;
  stub: { asksNext: string; wouldDo: string };
}

export const NONE_ID = 'none_of_these';

export const NONE_DESCRIPTION =
  'The request is not about banking, or no banking service fits it.';

/** id, name, description, asksNext, wouldDo */
export type AgentRow = readonly [string, string, string, string, string];

export function defineDomain(domain: Domain, rows: readonly AgentRow[]): Agent[] {
  return rows.map(([id, name, description, asksNext, wouldDo]) => ({
    id,
    name,
    description,
    domain,
    stub: { asksNext, wouldDo },
  }));
}
