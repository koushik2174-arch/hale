import { FOOD_CATALOG } from './food-catalog';
import type { CatalogFood, PortionUnit } from './food-catalog';
import { boundedQuantity, convertPortion } from './portions';

export interface ParsedPortion {
  /** The words this portion came from, e.g. "2 rotis". */
  phrase: string;
  /** Only the words naming the food, e.g. "rotis"; what an AI may see for an unknown food. */
  foodWords: string;
  /** The catalog match, or null when the words name something the catalog doesn't know. */
  food: CatalogFood | null;
  /** Amount in the food's own unit (or as stated when unmatched). */
  quantity: number;
  /** False when the amount had to be guessed: a unit with no conversion, or a clamped number. */
  exact: boolean;
  /** Came after "with": in "lunch with Priya" that's a person, so it's never sent to an AI. */
  afterWith: boolean;
}

/** More than this many parts is not a meal; the rest are ignored. */
export const MAX_PARTS = 20;

const NUMBER_WORDS: Readonly<Record<string, number>> = {
  half: 0.5,
  aadha: 0.5,
  a: 1,
  an: 1,
  one: 1,
  ek: 1,
  two: 2,
  do: 2,
  three: 3,
  teen: 3,
  four: 4,
  char: 4,
  five: 5,
  paanch: 5,
  six: 6,
};

const UNIT_WORDS: Readonly<Record<string, PortionUnit>> = {
  katori: 'katori',
  katoris: 'katori',
  bowl: 'katori',
  bowls: 'katori',
  plate: 'plate',
  plates: 'plate',
  cup: 'cup',
  cups: 'cup',
  glass: 'glass',
  glasses: 'glass',
  tbsp: 'tbsp',
  tablespoon: 'tbsp',
  tablespoons: 'tbsp',
  spoon: 'tbsp',
  spoons: 'tbsp',
  tsp: 'tsp',
  teaspoon: 'tsp',
  teaspoons: 'tsp',
  slice: 'slice',
  slices: 'slice',
  handful: 'handful',
  handfuls: 'handful',
  scoop: 'scoop',
  scoops: 'scoop',
  piece: 'piece',
  pieces: 'piece',
  pc: 'piece',
  pcs: 'piece',
};

/** Words that say nothing about which food it is: dropped before matching. */
const FILLER = new Set([
  'of',
  'the',
  'some',
  'fresh',
  'homemade',
  'little',
  'small',
  'medium',
  'large',
  'big',
  'hot',
  'cold',
  'ki',
  'ka',
  'ke',
  'i',
  'my',
  'had',
  'ate',
  'for',
  'maine',
  'khaya',
  'breakfast',
  'lunch',
  'dinner',
  'snack',
  'today',
  'yesterday',
  'tonight',
  'morning',
  'evening',
  'night',
]);

const BY_ALIAS = new Map<string, CatalogFood>(
  FOOD_CATALOG.flatMap((food) => food.aliases.map((alias) => [alias, food] as const)),
);

/**
 * The catalog food these exact words name, or null. Every word must be covered: "egg biryani"
 * is not "chicken biryani", and guessing wrong would put the wrong numbers on someone's day.
 */
export function findFood(words: string): CatalogFood | null {
  const name = words.trim().toLowerCase().replace(/\s+/g, ' ');
  const exact = BY_ALIAS.get(name);
  if (exact) return exact;
  // Plurals: "idlis", "dosas", "eggs".
  const singular = name.replace(/(e?s)$/, '');
  return BY_ALIAS.get(singular) ?? BY_ALIAS.get(name.replace(/s$/, '')) ?? null;
}

function readQuantity(words: string[]): { quantity: number; explicit: boolean; rest: string[] } {
  const [first, ...rest] = words;
  if (first === undefined) return { quantity: 1, explicit: false, rest: words };
  const fraction = /^(\d+)\/(\d+)$/.exec(first);
  if (fraction) {
    const value = Number(fraction[1]) / Number(fraction[2]);
    // "1/0" is a typo, not infinity.
    return Number.isFinite(value) && value > 0
      ? { quantity: value, explicit: true, rest }
      : { quantity: 1, explicit: false, rest };
  }
  if (first === '½') return { quantity: 0.5, explicit: true, rest };
  const numeric = Number(first);
  if (first !== '' && Number.isFinite(numeric) && numeric > 0) {
    return { quantity: numeric, explicit: true, rest };
  }
  const word = NUMBER_WORDS[first];
  return word === undefined
    ? { quantity: 1, explicit: false, rest: words }
    : { quantity: word, explicit: true, rest };
}

/**
 * Plain foods eaten alongside a dish ("rajma chawal", "dal roti", "idli sambar"). A phrase can
 * split into foods only if at most one part is something else: "egg biryani" is one dish, not
 * an egg plus the catalog's chicken biryani.
 */
const SIDES = new Set([
  'roti',
  'pav',
  'rice',
  'jeera-rice',
  'dal',
  'sambar',
  'chutney',
  'curd',
  'raita',
  'salad',
  'idli',
  'chai',
  'coffee',
  'milk',
]);

/** Words that usually name a variant ("paneer paratha", "egg rice"), never a food of their own in a split. */
const VARIANT_WORDS = new Set([
  'egg',
  'eggs',
  'anda',
  'paneer',
  'chicken',
  'mutton',
  'fish',
  'prawn',
  'aloo',
  'gobi',
  'butter',
  'ghee',
  'masala',
  'veg',
  'plain',
]);

/**
 * "dal chawal", "rice dal": two foods said as one phrase. Accepted only when consecutive exact
 * aliases cover every word, so a dish the catalog doesn't know is never split into guesses.
 */
export function splitFoods(words: string): CatalogFood[] | null {
  const parts = words.split(' ');
  const best: (CatalogFood[] | null)[] = Array.from({ length: parts.length + 1 }, () => null);
  best[0] = [];
  for (let end = 1; end <= parts.length; end++) {
    for (let start = 0; start < end; start++) {
      const before = best[start];
      const span = parts.slice(start, end).join(' ');
      const food = before && !VARIANT_WORDS.has(span) ? findFood(span) : null;
      // Fewest foods wins: "dahi chawal" stays curd rice rather than curd + rice.
      if (before && food && (best[end] === null || (best[end]?.length ?? 0) > before.length + 1)) {
        best[end] = [...before, food];
      }
    }
  }
  const found = best[parts.length];
  if (!found || found.length < 2) return null;
  return found.filter((food) => !SIDES.has(food.id)).length <= 1 ? found : null;
}

function parsePortion(phrase: string, afterWith: boolean): ParsedPortion[] {
  const words = phrase.split(/\s+/).filter((w) => w && !FILLER.has(w));
  if (words.length === 0) return [];
  const { quantity, explicit, rest } = readQuantity(words);
  const unitWord = rest[0];
  const statedUnit = unitWord === undefined ? undefined : UNIT_WORDS[unitWord];
  const foodWords = (statedUnit ? rest.slice(1) : rest).filter((w) => !FILLER.has(w)).join(' ');
  if (!foodWords) return [];

  const food = findFood(foodWords);
  if (!food) {
    const together = splitFoods(foodWords);
    if (together) {
      // One amount for several foods says nothing about each: one portion each, as a guess.
      return together.map((each) => ({
        phrase,
        foodWords: each.name.toLowerCase(),
        food: each,
        quantity: 1,
        exact: !explicit && !statedUnit,
        afterWith,
      }));
    }
    return [
      {
        phrase,
        foodWords,
        food: null,
        quantity: boundedQuantity(quantity).quantity,
        exact: false,
        afterWith,
      },
    ];
  }

  // "10 almonds" counts pieces; "2 tbsp ghee" is 6 tsp; "a plate of idli" has no honest answer.
  const from: PortionUnit = statedUnit ?? (explicit && food.piecesPerUnit ? 'piece' : food.unit);
  const converted = convertPortion(quantity, from, food.unit, food.piecesPerUnit);
  const bounded = boundedQuantity(converted ?? quantity);
  return [
    {
      phrase,
      foodWords,
      food,
      quantity: bounded.quantity,
      exact: converted !== null && !bounded.clamped,
      afterWith,
    },
  ];
}

/**
 * Reads a typed or spoken meal ("2 rotis, dal and a katori of bhindi") into catalog portions.
 * Deterministic and offline: typing a meal never needs the AI.
 */
export function parseMealText(text: string): ParsedPortion[] {
  const pieces = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s,/+&½.]/gu, ' ')
    // A full stop ends a word unless it is a decimal point ("1.5 katori").
    .replace(/\.(?!\d)/g, ' ')
    .split(/(,|\+|&|\n|\band\b|\baur\b|\bwith\b|\bplus\b)/);

  const portions: ParsedPortion[] = [];
  let afterWith = false;
  for (const [index, piece] of pieces.entries()) {
    if (index % 2 === 1) {
      // A separator: remember whether the next part follows "with".
      afterWith = piece.trim() === 'with';
      continue;
    }
    portions.push(...parsePortion(piece.trim(), afterWith));
    if (portions.length >= MAX_PARTS) break;
  }
  return portions.slice(0, MAX_PARTS);
}
