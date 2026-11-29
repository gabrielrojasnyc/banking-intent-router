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

  test('each agent has distinct sample answers and outcomes with valid service links', () => {
    for (const agent of AGENTS) {
      expect(agent.examples, agent.id).toBeDefined();
      expect(agent.examples.length, agent.id).toBeGreaterThanOrEqual(2);
      const replies = new Set<string>();
      const outcomes = new Set<string>();
      for (const [reply, nextStep, nextAgentId] of agent.examples) {
        expect(reply.trim(), agent.id).toBeTruthy();
        expect(nextStep.trim(), agent.id).toBeTruthy();
        expect(nextStep, agent.id).not.toBe(agent.stub.wouldDo);
        replies.add(reply);
        outcomes.add(nextStep);
        if (nextAgentId) {
          expect(nextAgentId, agent.id).not.toBe(agent.id);
          expect(agentById(nextAgentId), nextAgentId).toBeDefined();
        }
      }
      expect(replies.size, agent.id).toBe(agent.examples.length);
      expect(outcomes.size, agent.id).toBe(agent.examples.length);
    }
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
