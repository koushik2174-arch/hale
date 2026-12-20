import type { ClarifyingQuestion, MealItem, MealSlot, PortionUnit } from '@hale/contracts';

/** How far one tap on − / + moves a portion: whole roti, half katori. */
export const PORTION_STEP: Readonly<Record<PortionUnit, number>> = {
  piece: 1,
  slice: 1,
  tbsp: 1,
  tsp: 1,
  scoop: 0.5,
  katori: 0.5,
  plate: 0.5,
  cup: 0.5,
  glass: 0.5,
  handful: 0.5,
};

/** The meal people are most likely logging at this hour; they can change it. */
export function slotForTime(date: Date): MealSlot {
  const hour = date.getHours();
  if (hour >= 4 && hour < 11) return 'breakfast';
  if (hour >= 11 && hour < 16) return 'lunch';
  if (hour >= 16 && hour < 19) return 'snack';
  return 'dinner';
}

/** One step up or down. Never below one step: removing an item is its own action. */
export function changeQuantity(
  items: readonly MealItem[],
  index: number,
  direction: 1 | -1,
): MealItem[] {
  return items.map((item, i) => {
    if (i !== index) return item;
    const step = PORTION_STEP[item.unit];
    const quantity = Math.min(50, Math.max(step, item.quantity + direction * step));
    return quantity === item.quantity ? item : { ...item, quantity, edited: true };
  });
}

export function removeItem(items: readonly MealItem[], index: number): MealItem[] {
  return items.filter((_, i) => i !== index);
}

/**
 * The answer to "Ghee on the roti?" becomes its own line, so the meal's numbers stay honest
 * and the answer is visible later. Mostly added fat, which is what these questions are about.
 */
export function extraItem(
  question: ClarifyingQuestion,
  option: ClarifyingQuestion['options'][number],
): MealItem | null {
  if (option.addKcal <= 0) return null;
  return {
    name: `${question.text.replace(/\?\s*$/, '')}: ${option.label}`.slice(0, 80),
    catalogId: null,
    quantity: 1,
    unit: 'tsp',
    perUnit: {
      kcal: option.addKcal,
      proteinG: 0,
      carbsG: 0,
      fatG: Math.round((option.addKcal / 9) * 10) / 10,
      fiberG: 0,
    },
    confidence: 'medium',
    edited: true,
  };
}

/** "½", "1½", "2": portions read the way people say them. */
export function formatQuantity(quantity: number): string {
  const whole = Math.floor(quantity);
  const rest = Math.round((quantity - whole) * 100) / 100;
  const fraction = rest === 0.5 ? '½' : rest === 0.25 ? '¼' : rest === 0.75 ? '¾' : '';
  if (fraction === '' && rest !== 0) return String(quantity);
  return whole === 0 ? fraction : `${String(whole)}${fraction}`;
}
