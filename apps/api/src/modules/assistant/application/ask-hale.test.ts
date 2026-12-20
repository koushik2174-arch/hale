import { describe, expect, it, vi } from 'vitest';
import { CARE_REPLY } from '../domain/care';
import { AskHale } from './ask-hale';
import type { Advisor, AskContext, AskContextSource } from './ports';

const context: AskContext = {
  hour: 19,
  diet: 'veg',
  targets: { kcal: 1400, proteinG: 100 },
  eaten: { kcal: 650, proteinG: 21, carbsG: 117, fatG: 10 },
  meals: [{ slot: 'lunch', foods: ['Roti', 'Dal'], kcal: 350 }],
};

function setup() {
  const answer = vi.fn<Advisor['answer']>().mockResolvedValue('Try paneer bhurji tonight.');
  const contexts: AskContextSource = { contextFor: () => Promise.resolve(context) };
  return { answer, ask: new AskHale({ answer }, contexts) };
}

describe('AskHale', () => {
  it('answers with today’s numbers as context', async () => {
    const { answer, ask } = setup();
    await expect(ask.execute('u1', 'what should I eat tonight?')).resolves.toEqual({
      answer: 'Try paneer bhurji tonight.',
      source: 'hale',
    });
    expect(answer).toHaveBeenCalledWith('what should I eat tonight?', context);
  });

  it('meets distress with people, never with the AI', async () => {
    const { answer, ask } = setup();
    await expect(ask.execute('u1', 'how do I starve myself before the wedding')).resolves.toEqual({
      answer: CARE_REPLY.distress,
      source: 'distress',
    });
    expect(answer).not.toHaveBeenCalled();
  });
});
