/**
 * Household-portion nutrition for common Indian meals. Values are typical home-cooked
 * estimates per unit, adapted from IFCT 2017 and standard recipe analyses; real dishes vary,
 * which is why the app shows ranges for photo estimates. "AI recognises, data counts": the
 * model names foods and portions; these numbers do the arithmetic.
 */
/** The one list of household units; the contract and the AI schema use the same words. */
export const PORTION_UNITS = [
  'piece',
  'katori',
  'plate',
  'cup',
  'glass',
  'tbsp',
  'tsp',
  'slice',
  'handful',
  'scoop',
] as const;
export type PortionUnit = (typeof PORTION_UNITS)[number];

export interface Nutrition {
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
}

export interface CatalogFood {
  id: string;
  name: string;
  /** Lower-case words people type or say for it, in English or common Hindi. */
  aliases: readonly string[];
  unit: PortionUnit;
  /** Nutrition for one `unit`. */
  perUnit: Nutrition;
  /** For foods counted in handfuls: how many pieces one handful holds ("10 almonds"). */
  piecesPerUnit?: number;
}

const n = (kcal: number, proteinG: number, carbsG: number, fatG: number, fiberG: number) => ({
  kcal,
  proteinG,
  carbsG,
  fatG,
  fiberG,
});

const food = (
  id: string,
  name: string,
  unit: PortionUnit,
  perUnit: Nutrition,
  aliases: readonly string[] = [],
): CatalogFood => ({ id, name, unit, perUnit, aliases: [name.toLowerCase(), ...aliases] });

export const FOOD_CATALOG: readonly CatalogFood[] = [
  // Breads
  food('roti', 'Roti', 'piece', n(100, 3, 18, 2, 2), [
    'rotis',
    'chapati',
    'chapatis',
    'chapathi',
    'phulka',
    'phulkas',
    'rotli',
  ]),
  food('paratha', 'Plain paratha', 'piece', n(230, 5, 32, 9, 3), [
    'paratha',
    'parathas',
    'parantha',
  ]),
  food('aloo-paratha', 'Aloo paratha', 'piece', n(290, 6, 40, 12, 4), ['aloo parantha']),
  food('thepla', 'Thepla', 'piece', n(130, 3.5, 17, 5, 2), ['theplas']),
  food('bread', 'Bread', 'slice', n(70, 2.5, 13, 1, 0.7), [
    'bread slice',
    'toast',
    'slices of bread',
  ]),
  food('pav', 'Pav', 'piece', n(120, 4, 22, 2, 1), ['pao', 'bun']),
  // Rice
  food('rice', 'Rice', 'katori', n(195, 4, 43, 0.4, 0.6), [
    'chawal',
    'steamed rice',
    'plain rice',
    'white rice',
  ]),
  food('jeera-rice', 'Jeera rice', 'katori', n(230, 4, 42, 5, 1)),
  food('pulao', 'Veg pulao', 'katori', n(220, 5, 36, 6, 2), ['pulao', 'pulav']),
  food('curd-rice', 'Curd rice', 'katori', n(220, 6, 32, 7, 1), ['dahi chawal', 'thayir sadam']),
  food('khichdi', 'Khichdi', 'katori', n(200, 7, 32, 5, 3), ['khichri']),
  food('chicken-biryani', 'Chicken biryani', 'plate', n(520, 25, 65, 17, 2), [
    'biryani',
    'chicken biriyani',
  ]),
  food('veg-biryani', 'Veg biryani', 'plate', n(420, 9, 65, 14, 4), ['veg biriyani']),
  // Dals and legumes
  food('dal', 'Dal', 'katori', n(150, 8, 20, 4, 4), [
    'daal',
    'dal tadka',
    'tadka dal',
    'yellow dal',
    'toor dal',
    'moong dal',
    'masoor dal',
  ]),
  food('dal-makhani', 'Dal makhani', 'katori', n(280, 9, 25, 16, 6)),
  food('rajma', 'Rajma', 'katori', n(210, 9, 28, 6, 7), ['rajmah', 'kidney beans']),
  food('chole', 'Chole', 'katori', n(240, 10, 32, 8, 8), [
    'chana masala',
    'chhole',
    'chickpea curry',
  ]),
  food('sambar', 'Sambar', 'katori', n(130, 6, 18, 4, 5), ['sambhar']),
  food('sprouts', 'Sprouts', 'katori', n(100, 7, 15, 1, 5), ['moong sprouts', 'sprout salad']),
  food('soya-chunks', 'Soya chunks curry', 'katori', n(160, 14, 12, 6, 4), [
    'soya chunks',
    'soya',
    'meal maker',
  ]),
  food('roasted-chana', 'Roasted chana', 'handful', n(110, 6, 17, 2, 5), ['chana', 'bhuna chana']),
  // Vegetables
  food('bhindi', 'Bhindi sabzi', 'katori', n(140, 3, 12, 9, 5), [
    'bhindi',
    'okra',
    'bhindi fry',
    'bhindi masala',
  ]),
  food('aloo-sabzi', 'Aloo sabzi', 'katori', n(180, 3, 25, 8, 3), [
    'aloo',
    'potato sabzi',
    'aloo jeera',
  ]),
  food('mixed-veg', 'Mixed veg sabzi', 'katori', n(130, 3, 14, 7, 4), [
    'sabzi',
    'sabji',
    'mixed veg',
    'vegetable curry',
    'veg curry',
  ]),
  food('palak-paneer', 'Palak paneer', 'katori', n(260, 13, 9, 19, 4)),
  food('paneer-butter-masala', 'Paneer butter masala', 'katori', n(350, 14, 12, 27, 2), [
    'paneer makhani',
    'shahi paneer',
  ]),
  food('paneer-bhurji', 'Paneer bhurji', 'katori', n(300, 17, 8, 22, 1), ['paneer']),
  food('paneer-tikka', 'Paneer tikka', 'piece', n(70, 4, 2, 5, 0.3)),
  food('salad', 'Salad', 'cup', n(30, 1, 6, 0.2, 2), ['green salad', 'kachumber']),
  // South Indian and snacks
  food('idli', 'Idli', 'piece', n(60, 2, 12, 0.3, 0.8), ['idlis', 'idly']),
  food('dosa', 'Plain dosa', 'piece', n(170, 4, 28, 5, 1), ['dosa', 'dosai']),
  food('masala-dosa', 'Masala dosa', 'piece', n(330, 7, 45, 13, 4)),
  food('upma', 'Upma', 'katori', n(200, 5, 30, 7, 2)),
  food('poha', 'Poha', 'plate', n(250, 5, 42, 7, 2), ['pohe', 'aval']),
  food('chutney', 'Coconut chutney', 'tbsp', n(45, 0.5, 2, 4, 1), ['chutney']),
  food('dhokla', 'Dhokla', 'piece', n(50, 2, 8, 1.5, 0.5)),
  food('moong-cheela', 'Moong dal cheela', 'piece', n(120, 7, 15, 3, 3), [
    'moong chilla',
    'cheela',
    'chilla',
  ]),
  food('besan-cheela', 'Besan cheela', 'piece', n(150, 7, 15, 7, 3), ['besan chilla']),
  food('samosa', 'Samosa', 'piece', n(260, 4, 28, 15, 2), ['samosas']),
  food('pakora', 'Pakora', 'piece', n(45, 1, 4, 3, 0.5), ['pakoras', 'pakoda', 'bhajji', 'bhaji']),
  food('vada-pav', 'Vada pav', 'piece', n(300, 6, 42, 12, 3)),
  food('pav-bhaji', 'Pav bhaji', 'plate', n(450, 10, 60, 19, 7)),
  food('instant-noodles', 'Instant noodles', 'plate', n(350, 8, 50, 14, 2), ['maggi', 'noodles']),
  // Eggs, meat, fish
  food('boiled-egg', 'Boiled egg', 'piece', n(75, 6.5, 0.5, 5, 0), [
    'egg',
    'eggs',
    'anda',
    'boiled eggs',
  ]),
  food('omelette', 'Omelette (2 eggs)', 'piece', n(190, 13, 2, 15, 0), [
    'omelette',
    'omlette',
    'omelet',
  ]),
  food('egg-curry', 'Egg curry', 'katori', n(260, 14, 8, 19, 1), ['anda curry']),
  food('chicken-curry', 'Chicken curry', 'katori', n(250, 24, 6, 14, 1), [
    'chicken',
    'chicken gravy',
  ]),
  food('butter-chicken', 'Butter chicken', 'katori', n(380, 26, 10, 26, 1), ['murgh makhani']),
  food('chicken-tikka', 'Chicken tikka', 'piece', n(45, 8, 1, 1.5, 0), ['tandoori chicken']),
  food('fish-curry', 'Fish curry', 'katori', n(220, 22, 6, 12, 1), ['fish', 'machli']),
  // Dairy and drinks
  food('curd', 'Curd', 'katori', n(90, 5, 7, 5, 0), ['dahi', 'yogurt', 'yoghurt']),
  food('raita', 'Raita', 'katori', n(100, 5, 8, 5, 1)),
  food('milk', 'Milk', 'glass', n(150, 8, 12, 7.5, 0), ['doodh']),
  food('chai', 'Chai', 'cup', n(80, 2, 11, 3, 0), ['tea', 'masala chai', 'cutting chai']),
  food('coffee', 'Coffee with milk', 'cup', n(70, 2, 8, 3, 0), ['coffee', 'filter coffee']),
  food('lassi', 'Sweet lassi', 'glass', n(220, 7, 34, 6, 0), ['lassi']),
  food('whey', 'Whey protein', 'scoop', n(120, 24, 3, 1.5, 0), [
    'protein shake',
    'whey',
    'protein powder',
  ]),
  // Fruit, nuts, extras
  food('banana', 'Banana', 'piece', n(105, 1.3, 27, 0.4, 3), ['bananas', 'kela']),
  food('apple', 'Apple', 'piece', n(95, 0.5, 25, 0.3, 4), ['apples', 'seb']),
  {
    ...food('almonds', 'Almonds', 'handful', n(70, 2.6, 2.5, 6, 1.5), ['badam']),
    piecesPerUnit: 10,
  },
  food('peanut-butter', 'Peanut butter', 'tbsp', n(95, 4, 3, 8, 1)),
  food('oats', 'Oats with milk', 'katori', n(230, 9, 33, 7, 4), ['oats', 'oatmeal', 'porridge']),
  food('ghee', 'Ghee', 'tsp', n(45, 0, 0, 5, 0)),
  food('butter', 'Butter', 'tsp', n(35, 0, 0, 4, 0)),
  food('gulab-jamun', 'Gulab jamun', 'piece', n(150, 2, 22, 6, 0.3), ['gulab jamuns']),
];

export const catalogById = new Map(FOOD_CATALOG.map((f) => [f.id, f]));
