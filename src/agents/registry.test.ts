import { describe, expect, test } from 'vitest';
import { AGENTS, agentById, choiceCriteria } from './registry';
import { DOMAINS, NONE_ID } from './types';

describe('agent registry', () => {
  test('ids are unique and snake_case', () => {
    const ids = AGENTS.map((agent) => agent.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z][a-z0-9_]*$/);
  });

  test('size fits one Jev choice', () => {
    const optionCount = Object.keys(choiceCriteria()).length;
    expect(optionCount).toBeGreaterThanOrEqual(180);
    expect(optionCount).toBeLessThanOrEqual(254);
  });

  test('every domain has at least 12 agents', () => {
    for (const domain of DOMAINS) {
      const inDomain = AGENTS.filter((agent) => agent.domain === domain);
      expect(inDomain.length, domain).toBeGreaterThanOrEqual(12);
    }
  });

  test('descriptions are 140 characters or fewer and unique', () => {
    const descriptions = AGENTS.map((agent) => agent.description);
    expect(new Set(descriptions).size).toBe(descriptions.length);
    for (const agent of AGENTS) {
      expect(agent.description.length, agent.id).toBeLessThanOrEqual(140);
    }
  });

  test('criteria include the none option', () => {
    expect(choiceCriteria()[NONE_ID]).toBeDefined();
  });

  test('the none option is not a routable agent', () => {
    expect(agentById(NONE_ID)).toBeUndefined();
  });

  test('look-alike groups exist', () => {
    const lookAlikes = [
      'report_lost_card',
      'freeze_card',
      'card_fraud_report',
      'dispute_charge',
      'duplicate_charge',
      'replace_damaged_card',
    ];
    for (const id of lookAlikes) expect(agentById(id), id).toBeDefined();
  });
});
