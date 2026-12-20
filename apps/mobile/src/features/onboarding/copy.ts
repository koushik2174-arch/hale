/** Every string onboarding shows. ≤ 20 words, a number then a next step, no exclamation marks. */
export const copy = {
  back: 'Back',
  continue: 'Continue',
  finish: 'See my plan',
  stepOf: (step: number, total: number) => `Step ${String(step)} of ${String(total)}`,

  orb: 'Hale',
  notYou: 'Not your number? Use another one',
  invalid: {
    birthYear: 'Check the year you were born',
    heightRange: 'Height should be 120 to 230 cm',
    weightRange: 'Weight should be 30 to 250 kg',
    targetNotBelow: 'Pick a target below your current weight',
    targetUnhealthy: 'That’s below a healthy weight for your height',
  },
  units: { cm: 'cm', ftIn: 'ft, in', kg: 'kg', lb: 'lb' },
  withUnit: (label: string, unit: string) => `${label} (${unit})`,
  name: {
    hello: 'Hi, I’m Hale. Your plan takes about a minute.',
    title: 'What should I call you?',
    label: 'First name',
  },
  goal: {
    title: 'What matters most right now?',
    options: {
      lose_weight: { title: 'Lose weight', detail: 'A steady pace you can keep' },
      build_strength: { title: 'Build strength', detail: 'More protein, a small surplus' },
      eat_better: { title: 'Eat better', detail: 'Balanced meals, steady weight' },
      improve_marker: {
        title: 'Improve a health marker',
        detail: 'Like cholesterol or blood sugar',
      },
    },
  },
  why: {
    title: 'Why does this matter to you?',
    label: 'In your words',
    hint: 'One line. I’ll bring it back on harder days.',
    placeholder: 'Feel lighter at my sister’s wedding',
    skip: 'Skip for now',
  },
  about: {
    title: 'A little about you',
    sexLabel: 'Sex',
    sexHint: 'Used only for the calorie maths.',
    sex: { female: 'Female', male: 'Male' },
    yearLabel: 'Year you were born',
    yearPlaceholder: '1998',
    pregnantLabel: 'Are you pregnant or breastfeeding?',
    yes: 'Yes',
    no: 'No',
  },
  measures: {
    title: 'Your height and weight',
    hint: 'Today’s weight is fine. It only sets the starting point.',
    height: 'Height',
    weight: 'Weight',
    feet: 'Feet',
    inches: 'Inches',
  },
  target: {
    title: 'Where do you want to get to?',
    label: 'Target weight',
    lowest: (kg: string) => `For your height, ${kg} kg is the lowest healthy target.`,
    paceLabel: 'Pace',
    pace: {
      gentle: { title: 'Gentle', detail: 'About 0.25 kg a week' },
      steady: { title: 'Steady', detail: 'About 0.5 kg a week' },
      brisk: { title: 'Brisk', detail: 'About 0.75 kg a week' },
    },
    previewDate: (kg: string, date: string, kcal: string) =>
      `Around ${kg} kg by ${date}. ${kcal} kcal a day.`,
    previewNoDate: (kcal: string) => `${kcal} kcal a day.`,
    floored: (kcal: string) => `Your plan stays at a safe ${kcal} kcal, so this takes longer.`,
    previewing: 'Working out your date…',
    previewUnavailable: 'Your date shows once you’re back online. You can still continue.',
  },
  activity: {
    title: 'How active is a normal day?',
    options: {
      sedentary: { title: 'Mostly sitting', detail: 'Desk job, little walking' },
      light: { title: 'Lightly active', detail: 'Walks, chores, 1 to 3 workouts a week' },
      moderate: { title: 'Active', detail: 'On your feet a lot, or 3 to 5 workouts' },
      very_active: { title: 'Very active', detail: 'Physical job or daily training' },
    },
  },
  diet: {
    title: 'How do you eat?',
    options: {
      veg: { title: 'Vegetarian', detail: 'Dal, paneer, curd' },
      eggetarian: { title: 'Eggetarian', detail: 'Vegetarian plus eggs' },
      non_veg: { title: 'Non-vegetarian', detail: 'Chicken, fish and eggs too' },
      vegan: { title: 'Vegan', detail: 'No dairy, no eggs' },
    },
  },
  stop: {
    under18: {
      title: 'Hale is built for adults',
      body: 'Growing bodies need different numbers. A doctor or school nutritionist can plan with you.',
    },
    pregnant: {
      title: 'Let’s hold off on a calorie plan',
      body: 'Pregnancy and breastfeeding change what your body needs. Your doctor is the right guide for now.',
    },
    change: 'Change my answer',
  },
  reveal: {
    eyebrow: (name: string) => `Your plan, ${name}`,
    kcalUnit: 'kcal a day',
    protein: (g: string) => `${g} g protein`,
    macros: (carbs: string, fat: string, fiber: string) =>
      `${carbs} g carbs · ${fat} g fat · ${fiber} g fibre`,
    whyTitle: 'Why these numbers',
    burn: (maintenance: string, bmr: string, factor: string) =>
      `You burn about ${maintenance} kcal a day: ${bmr} at rest, times ${factor} for your activity.`,
    lose: (less: string, perWeek: string) =>
      `Eating ${less} kcal less loses about ${perWeek} kg a week.`,
    loseBy: (less: string, perWeek: string, kg: string, date: string) =>
      `Eating ${less} kcal less loses about ${perWeek} kg a week, reaching ${kg} kg around ${date}.`,
    gain: (more: string) => `Eating ${more} kcal more gives muscle what it needs to grow.`,
    maintain: 'Eating about that much keeps your weight steady while your meals improve.',
    floored: (kcal: string) =>
      `${kcal} kcal is the safe minimum, so your pace is slower than you picked.`,
    habitsTitle: 'Three habits to start',
    start: 'Start my day',
    edit: 'Change answers',
    loadFailed: 'Couldn’t load your plan. Your answers are saved.',
    loadOffline: 'You’re offline. Your plan is saved and will load once you’re connected.',
    retry: 'Try again',
  },
  habits: {
    protein: {
      title: 'Protein at every meal',
      reason: (g: string, perMeal: string) =>
        `${g} g a day is about ${perMeal} g at each main meal.`,
    },
    vegan: {
      title: 'Tofu, chana or soy at lunch',
      reason: 'The easiest protein wins on a vegan plate.',
    },
    veg: {
      title: 'Dal, paneer or curd at lunch',
      reason: 'A katori of dal and curd adds about 15 g protein.',
    },
    eggs: {
      title: 'Eggs or curd at breakfast',
      reason: 'Two eggs start your day with about 12 g protein.',
    },
    sabzi: {
      title: 'Half a plate of sabzi',
      reason: (kcal: string) =>
        `It fills you up for few calories, so ${kcal} kcal feels like enough.`,
    },
    snack: {
      title: 'A snack after training',
      reason: 'Curd with fruit or a glass of milk adds 10 to 15 g protein.',
    },
    veggies: {
      title: 'Two katori of vegetables daily',
      reason: (g: string) => `They carry most of your ${g} g fibre for the day.`,
    },
  },
  errors: {
    offline: 'You’re offline. Your answers are saved here, so try again when connected.',
    slow: 'Hale is taking longer than usual. Try again in a moment.',
    generic: 'Couldn’t save your plan. Your answers are kept, so try again.',
    incomplete: 'One answer needs another look. Taking you there.',
  },
} as const;
