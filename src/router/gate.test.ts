import { describe, expect, test } from 'vitest';
import { NONE_ID } from '@/agents/types';
import { DEFAULT_THRESHOLDS, resolveOutcome, topProbabilities } from './gate';
import type { Decision } from './types';

function decision(overrides: Partial<Decision> = {}): Decision {
  return {
    agentId: 'card_fraud_report',
    confidence: 0.91,
    probabilities: {
      card_fraud_report: 0.91,
      dispute_charge: 0.05,
      freeze_card: 0.03,
      [NONE_ID]: 0.01,
    },
    needsHuman: 0.1,
    latencyMs: 84,
    source: 'jev',
    modelId: 'jev-1.14.0',
    ...overrides,
  };
}

describe('resolveOutcome', () => {
  test('a confident pick routes without offering a person', () => {
    expect(resolveOutcome(decision())).toEqual({
      kind: 'routed',
      agentId: 'card_fraud_report',
      offerHuman: false,
    });
  });

  test('needs-human above the gate offers a person alongside the agent', () => {
    expect(resolveOutcome(decision({ needsHuman: 0.8 }))).toEqual({
      kind: 'routed',
      agentId: 'card_fraud_report',
      offerHuman: true,
    });
  });

  test('below the gate shows the top three, most likely first', () => {
    const outcome = resolveOutcome(
      decision({
        confidence: 0.4,
        probabilities: { freeze_card: 0.4, report_lost_card: 0.35, dispute_charge: 0.2, unfreeze_card: 0.05 },
        agentId: 'freeze_card',
      }),
    );
    expect(outcome).toEqual({
      kind: 'did_you_mean',
      candidates: ['freeze_card', 'report_lost_card', 'dispute_charge'],
      offerHuman: false,
    });
  });

  test('did_you_mean never lists the none option', () => {
    const outcome = resolveOutcome(
      decision({
        confidence: 0.4,
        agentId: 'freeze_card',
        probabilities: { freeze_card: 0.4, [NONE_ID]: 0.35, dispute_charge: 0.15, unfreeze_card: 0.1 },
      }),
    );
    expect(outcome).toMatchObject({
      kind: 'did_you_mean',
      candidates: ['freeze_card', 'dispute_charge', 'unfreeze_card'],
    });
  });

  test('a confident none_of_these means no agent fits and a person is offered', () => {
    const outcome = resolveOutcome(
      decision({ agentId: NONE_ID, confidence: 0.9, probabilities: { [NONE_ID]: 0.9, freeze_card: 0.1 } }),
    );
    expect(outcome).toEqual({ kind: 'no_agent', offerHuman: true });
  });

  test('the confidence gate is inclusive', () => {
    const atGate = decision({ confidence: DEFAULT_THRESHOLDS.confidence });
    expect(resolveOutcome(atGate).kind).toBe('routed');
  });

  test('fallback decisions never route on their own', () => {
    const outcome = resolveOutcome(decision({ source: 'fallback', confidence: 0.99 }));
    expect(outcome.kind).toBe('did_you_mean');
  });

  test('custom thresholds replace the defaults', () => {
    const outcome = resolveOutcome(decision(), { confidence: 0.95, needsHuman: 0.7 });
    expect(outcome.kind).toBe('did_you_mean');
  });
});

describe('topProbabilities', () => {
  test('returns the n most likely options, including none, most likely first', () => {
    expect(topProbabilities(decision(), 2)).toEqual([
      { agentId: 'card_fraud_report', probability: 0.91 },
      { agentId: 'dispute_charge', probability: 0.05 },
    ]);
  });
});
