import { describe, expect, test, vi } from 'vitest';
import { compareQuery } from './compare';
import type { DecideFn } from './decide';
import type { GenerateFn } from './labPick';
import type { Decision } from './types';

const decision: Decision = {
  agentId: 'freeze_card',
  confidence: 0.9,
  probabilities: { freeze_card: 0.9, unfreeze_card: 0.1 },
  needsHuman: 0,
  latencyMs: 90,
  source: 'jev',
  modelId: 'jev',
};

function deps() {
  const decide = vi.fn<DecideFn>().mockResolvedValue(decision);
  const generate = vi.fn<GenerateFn>().mockResolvedValue({
    toolCalls: [{ toolName: 'freeze_card' }],
    response: { modelId: 'lab' },
  });
  return { decide, generate };
}

describe('compareQuery', () => {
  test('an empty query calls neither model', async () => {
    const { decide, generate } = deps();
    expect(await compareQuery('   ', { decide, generate })).toBeNull();
    expect(decide).not.toHaveBeenCalled();
    expect(generate).not.toHaveBeenCalled();
  });

  test('both models receive the same trimmed and capped query', async () => {
    const { decide, generate } = deps();
    const result = await compareQuery(`  ${'x'.repeat(400)}`, { decide, generate });
    expect(decide.mock.calls[0][0]).toHaveLength(280);
    expect(generate.mock.calls[0][0].prompt).toBe(decide.mock.calls[0][0]);
    expect(result?.jev.query).toHaveLength(280);
  });

  test('the caller abort signal reaches the general model, which is not retried', async () => {
    const { decide, generate } = deps();
    const controller = new AbortController();
    await compareQuery('freeze my card', { decide, generate }, controller.signal);

    const options = generate.mock.calls[0][0];
    expect(options.maxRetries).toBe(0);
    controller.abort();
    expect(options.abortSignal.aborted).toBe(true);
  });
});
