import type { MealItem } from './meal-item';
import { boundedQuantity, convertPortion } from './portions';
import type { RecognizedFood } from './recognition';
import { findFood, parseMealText } from './text-meal-parser';
import type { ParsedPortion } from './text-meal-parser';

export interface MatchResult {
  items: MealItem[];
  /** Names neither the catalog nor the model could put numbers on. */
  unmatched: string[];
}

/**
 * "AI recognises, data counts": a recognised food takes the catalog's numbers when the catalog
 * knows exactly that food and the portion converts; otherwise the model's own estimate stands,
 * marked low confidence, so "mutton biryani" is never priced as chicken.
 */
export function matchToCatalog(foods: readonly RecognizedFood[]): MatchResult {
  const items: MealItem[] = [];
  const unmatched: string[] = [];
  for (const recognized of foods) {
    const food = findFood(recognized.name);
    const converted = food
      ? convertPortion(
          recognized.quantity,
          recognized.unit ?? food.unit,
          food.unit,
          food.piecesPerUnit,
        )
      : null;
    if (food && converted !== null) {
      const bounded = boundedQuantity(converted);
      items.push({
        name: food.name,
        catalogId: food.id,
        quantity: bounded.quantity,
        unit: food.unit,
        perUnit: food.perUnit,
        confidence: bounded.clamped ? 'low' : recognized.confidence,
        edited: false,
      });
    } else if (recognized.estimatedPerUnit) {
      items.push({
        name: recognized.name,
        catalogId: null,
        quantity: boundedQuantity(recognized.quantity).quantity,
        unit: recognized.unit ?? 'piece',
        perUnit: recognized.estimatedPerUnit,
        confidence: 'low',
        edited: false,
      });
    } else {
      unmatched.push(recognized.name);
    }
  }
  return { items, unmatched };
}

export interface TextMatch extends MatchResult {
  /** Unknown food words it is safe to ask an AI about: never what followed "with". */
  askable: string[];
}

/** Typed text read by the parser alone; unknown words come back as unmatched. */
export function matchText(text: string): TextMatch {
  const portions = parseMealText(text);
  const items: MealItem[] = [];
  for (const portion of portions) {
    if (portion.food) {
      items.push({
        name: portion.food.name,
        catalogId: portion.food.id,
        quantity: portion.quantity,
        unit: portion.food.unit,
        perUnit: portion.food.perUnit,
        // The person said what and how much; only a guessed amount lowers confidence.
        confidence: portion.exact ? 'high' : 'low',
        edited: false,
      });
    }
  }
  const unknown = portions.filter((p): p is ParsedPortion & { food: null } => p.food === null);
  return {
    items,
    unmatched: unknown.map((p) => p.foodWords),
    askable: unknown.filter(isAskable).map((p) => p.foodWords),
  };
}

/** Words that put a person or a place next to food: "at rahul's", "mom ne banaya", "sent by". */
const CONTEXT_WORDS = new Set([
  'at',
  'from',
  'by',
  'to',
  'ne',
  'se',
  'ka',
  'ghar',
  'house',
  'home',
  'place',
  'office',
  'made',
  'cooked',
  'banaya',
  'sent',
  'bought',
  'ordered',
  'mom',
  'mummy',
  'maa',
  'dad',
  'papa',
  'wife',
  'husband',
  'friend',
  'friends',
  'sister',
  'brother',
  'meri',
  'mera',
  'mere',
  'my',
  'our',
]);

/**
 * A second guard behind the person's own tap on "Estimate with AI": short, purely alphabetic
 * food words only. Anything after "with" or next to a person or place word is never sent.
 */
function isAskable(portion: ParsedPortion): boolean {
  const words = portion.foodWords.split(' ');
  return (
    !portion.afterWith &&
    words.length <= 3 &&
    words.every((word) => /^\p{L}{3,}$/u.test(word) && !CONTEXT_WORDS.has(word))
  );
}
