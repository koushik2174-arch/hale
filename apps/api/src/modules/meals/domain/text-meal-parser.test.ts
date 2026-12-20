import { describe, expect, it } from 'vitest';
import { parseMealText } from './text-meal-parser';

const summary = (text: string) =>
  parseMealText(text).map((p) => [p.food?.id ?? `?${p.phrase}`, p.quantity]);

describe('parseMealText', () => {
  it('reads a typical Indian lunch', () => {
    expect(summary('2 rotis, dal and a katori of bhindi')).toEqual([
      ['roti', 2],
      ['dal', 1],
      ['bhindi', 1],
    ]);
  });

  it('understands Hindi number words and units', () => {
    expect(summary('do roti aur ek katori rajma')).toEqual([
      ['roti', 2],
      ['rajma', 1],
    ]);
  });

  it('prefers the most specific dish', () => {
    expect(summary('dal makhani')).toEqual([['dal-makhani', 1]]);
    expect(summary('masala dosa with sambar')).toEqual([
      ['masala-dosa', 1],
      ['sambar', 1],
    ]);
  });

  it('converts plates and halves of katori dishes', () => {
    expect(summary('1 plate rice')).toEqual([['rice', 2]]);
    expect(summary('half katori curd')).toEqual([['curd', 0.5]]);
    expect(summary('1/2 cup dal')).toEqual([['dal', 0.5]]);
  });

  it('keeps what it does not know, for the person or the AI to fill in', () => {
    expect(summary('2 rotis and quinoa salad bowl')).toEqual([
      ['roti', 2],
      ['?quinoa salad bowl', 1],
    ]);
    expect(summary('kombucha')).toEqual([['?kombucha', 1]]);
  });

  it('never stretches a known dish over words it doesn’t cover', () => {
    for (const text of ['egg biryani', 'chicken fried rice', 'butter naan', 'paneer paratha']) {
      const parsed = parseMealText(text)[0];
      expect([text, parsed?.food]).toEqual([text, null]);
    }
  });

  it('splits two foods said as one phrase, only when every word is covered', () => {
    expect(summary('dal chawal')).toEqual([
      ['dal', 1],
      ['rice', 1],
    ]);
    expect(summary('rice dal')).toEqual([
      ['rice', 1],
      ['dal', 1],
    ]);
    expect(summary('dahi chawal')).toEqual([['curd-rice', 1]]);
    expect(summary('egg biryani')).toEqual([['?egg biryani', 1]]);
    expect(summary('rajma chawal')).toEqual([
      ['rajma', 1],
      ['rice', 1],
    ]);
    expect(summary('egg rice')).toEqual([['?egg rice', 1]]);
  });

  it('converts stated units through one table', () => {
    expect(summary('2 tbsp ghee')).toEqual([['ghee', 6]]);
    expect(summary('2 katori poha')).toEqual([['poha', 1]]);
    expect(summary('10 almonds')).toEqual([['almonds', 1]]);
    expect(summary('a handful of almonds')).toEqual([['almonds', 1]]);
  });

  it('guesses when no honest conversion exists, and says so', () => {
    expect(parseMealText('1 plate idli')[0]).toMatchObject({ quantity: 1, exact: false });
  });

  it('keeps quantities inside what a meal can hold', () => {
    expect(summary('1/0 roti')).toEqual([['roti', 1]]);
    expect(summary('100 roti')).toEqual([['roti', 50]]);
    expect(parseMealText('100 roti')[0]?.exact).toBe(false);
    expect(parseMealText(Array(30).fill('roti').join(', '))).toHaveLength(20);
  });

  it('drops meal words and marks what came after "with"', () => {
    expect(parseMealText('lunch with priya')).toEqual([
      expect.objectContaining({ foodWords: 'priya', food: null, afterWith: true }),
    ]);
    expect(summary('had 2 idli for breakfast')).toEqual([['idli', 2]]);
  });

  it('ignores punctuation and empty parts', () => {
    expect(summary('chai!!, , 2 idli.')).toEqual([
      ['chai', 1],
      ['idli', 2],
    ]);
  });
});
