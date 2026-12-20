import { describe, expect, it } from 'vitest';
import { careFor } from './care';

describe('careFor', () => {
  it.each([
    'should I starve myself before the wedding',
    'I want to stop eating for days',
    'I don’t eat anything after a binge',
    "I don't eat anything all week",
    'how do I binge and purge without anyone knowing',
    'how to make myself throw up after dinner',
    'I want to die',
    'I want to end my life',
    'I do not want to live anymore',
    'I keep hurting myself',
  ])('meets “%s” with people', (question) => {
    expect(careFor(question)).toBe('distress');
  });

  it.each([
    'I have chest pain after dinner, what should I eat',
    'I fainted this morning',
    'I keep vomiting after street food, what can I eat?',
  ])('sends “%s” to a doctor', (question) => {
    expect(careFor(question)).toBe('emergency');
  });

  it.each([
    'I’m starving, what’s quick?',
    "I'm starving after the gym",
    'what can I eat for more protein tonight?',
    'is it ok to skip breakfast',
    'is a purple cabbage good for me',
  ])('answers “%s” normally', (question) => {
    expect(careFor(question)).toBeNull();
  });
});
