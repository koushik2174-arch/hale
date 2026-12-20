import { describe, expect, it } from 'vitest';
import { AiUnavailableError } from '../domain/errors';
import type { Recognition } from '../domain/recognition';
import { AnalyzeMeal } from './analyze-meal';
import type { FoodRecognizer } from './ports';

const none: Recognition = { foods: [], question: null, problem: null, transcript: null };

function recognizer(overrides: Partial<FoodRecognizer> = {}): FoodRecognizer & { calls: string[] } {
  const calls: string[] = [];
  return {
    calls,
    fromPhoto: () => {
      calls.push('photo');
      return Promise.resolve({
        ...none,
        foods: [
          {
            name: 'Masala dosa',
            quantity: 1,
            unit: 'piece',
            estimatedPerUnit: null,
            confidence: 'high',
          },
        ],
      });
    },
    fromSpeech: () => {
      calls.push('speech');
      return Promise.resolve({ ...none, problem: 'nothing_heard' });
    },
    fromNames: (names) => {
      calls.push(`names:${names.join('|')}`);
      return Promise.resolve({
        ...none,
        foods: [
          {
            name: 'quinoa',
            quantity: 1,
            unit: 'katori',
            estimatedPerUnit: { kcal: 180, proteinG: 6, carbsG: 30, fatG: 3, fiberG: 3 },
            confidence: 'medium',
          },
        ],
      });
    },
    ...overrides,
  };
}

const photo = { kind: 'photo' as const, photo: { base64: 'x', mimeType: 'image/jpeg' } };

describe('AnalyzeMeal', () => {
  it('reads typed meals with the catalog alone when every word is known', async () => {
    const ai = recognizer();
    const draft = await new AnalyzeMeal(ai).execute({
      kind: 'text',
      text: '2 roti and dal',
      estimateUnknown: true,
    });
    expect(draft.items.map((i) => i.catalogId)).toEqual(['roti', 'dal']);
    expect(ai.calls).toEqual([]);
  });

  it('never sends typed words to the AI unless the person asks', async () => {
    const ai = recognizer();
    const draft = await new AnalyzeMeal(ai).execute({
      kind: 'text',
      text: '2 roti, quinoa',
      estimateUnknown: false,
    });
    expect(ai.calls).toEqual([]);
    expect(draft.unmatched).toEqual(['quinoa']);
  });

  it('asks the AI only about the words the catalog doesn’t know', async () => {
    const ai = recognizer();
    const draft = await new AnalyzeMeal(ai).execute({
      kind: 'text',
      text: '2 roti, quinoa',
      estimateUnknown: true,
    });
    expect(ai.calls).toEqual(['names:quinoa']);
    expect(draft.items.map((i) => i.name)).toEqual(['Roti', 'quinoa']);
    expect(draft.unmatched).toEqual([]);
  });

  it('keeps the parsed part when the AI fails on unknown words', async () => {
    const ai = recognizer({ fromNames: () => Promise.reject(new AiUnavailableError('busy')) });
    const draft = await new AnalyzeMeal(ai).execute({
      kind: 'text',
      text: '2 roti, quinoa',
      estimateUnknown: true,
    });
    expect(draft.items).toHaveLength(1);
    expect(draft.unmatched).toEqual(['quinoa']);
  });

  it('never asks the AI about what followed “with”', async () => {
    const ai = recognizer();
    await new AnalyzeMeal(ai).execute({
      kind: 'text',
      text: '2 roti, dal with priya',
      estimateUnknown: true,
    });
    expect(ai.calls).toEqual([]);
  });

  it('matches photo results to the catalog', async () => {
    const draft = await new AnalyzeMeal(recognizer()).execute(photo);
    expect(draft.items[0]).toMatchObject({ catalogId: 'masala-dosa', perUnit: { kcal: 330 } });
  });

  it('passes through why nothing was found', async () => {
    const draft = await new AnalyzeMeal(recognizer()).execute({
      kind: 'voice',
      audio: { base64: 'x', mimeType: 'audio/m4a' },
    });
    expect(draft.problem).toBe('nothing_heard');
  });

  it('refuses photo and voice when no AI is configured, but still reads text', async () => {
    const refuse = () => Promise.reject(new AiUnavailableError('off'));
    const off = recognizer({ fromPhoto: refuse, fromSpeech: refuse, fromNames: refuse });
    await expect(new AnalyzeMeal(off).execute(photo)).rejects.toBeInstanceOf(AiUnavailableError);
    const draft = await new AnalyzeMeal(off).execute({
      kind: 'text',
      text: 'quinoa and 2 idli',
      estimateUnknown: true,
    });
    expect(draft.items.map((i) => i.catalogId)).toEqual(['idli']);
    expect(draft.unmatched).toEqual(['quinoa']);
  });
});
