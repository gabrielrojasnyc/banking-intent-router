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
  /** Short copy for the card and its detail page. */
  cardDescription: string;
  domain: Domain;
  stub: { asksNext: string; wouldDo: string };
}

export const NONE_ID = 'none_of_these';

export const NONE_DESCRIPTION =
  'The request is not about banking, or no banking service fits it.';

export type AgentRow = readonly [
  id: string,
  name: string,
  description: string,
  asksNext: string,
  wouldDo: string,
  cardDescription: string,
];

export function defineDomain(domain: Domain, rows: readonly AgentRow[]): Agent[] {
  return rows.map(([id, name, description, asksNext, wouldDo, cardDescription]) => ({
    id,
    name,
    description,
    cardDescription,
    domain,
    stub: { asksNext, wouldDo },
  }));
}
