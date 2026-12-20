# Hale

A personal health assistant that does the heavy lifting. Log a meal by photo, voice or a few
typed words. Get calorie and protein targets from your own goal. Upload a blood report and
watch it change what you eat. Every morning there's one clear thing to do next.

> You eat, it counts. You upload, it explains. It notices, it nudges.

Runs on Android, iOS and the web from one Expo codebase, against a NestJS + Postgres API.

## What works

| Flow                    | What you do                                                   | What Hale does                                                                                                                                                                                                                |
| ----------------------- | ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Get my plan**         | Enter a phone number, answer about 8 one-tap questions        | Works out calories, protein, carbs, fat and fibre from your goal, and says why in plain words                                                                                                                                 |
| **Log a meal**          | Snap it, say it ("2 roti, dal and a bowl of curd") or type it | Splits the meal into foods, counts them from a curated Indian food catalog, shows an honest range, and lets you adjust portions in household units (katori, tsp, piece)                                                       |
| **Understand a report** | Upload a lab PDF or photo, or type the values                 | Reads the results, flags what needs a look in plain words, shows the trend from your last report, and offers food levers (a fat budget for high LDL, a carb budget for high HbA1c) that Today then tracks                     |
| **Today**               | Open the app                                                  | One brief from a rule engine ("Protein's at 21 of 100 g. Dal, paneer or curd at the next meal closes the gap."), rings, a meal timeline, a kind streak, Ask Hale, and at most two reminders a day, only for a meal you forgot |

Every screen has designed loading, empty, error, offline and success states. The log sheet is a
bottom sheet on phones, a centred modal on tablets and a side panel on desktop.

## Run it locally

Needs Node 24 and pnpm 12.

```sh
pnpm install
cp apps/api/.env.example apps/api/.env
pnpm --filter @hale/api db:start     # embedded Postgres on :5433 (leave running)
pnpm --filter @hale/api db:deploy    # apply migrations
pnpm --filter @hale/api dev          # API on :3000
pnpm --filter @hale/mobile start     # Expo: press w for web, a for Android
```

**AI is optional.** Add a free Gemini key as `GEMINI_API_KEY` in `apps/api/.env` to turn on
photo and voice logging, report reading and Ask. Without one, those features say they're off and
offer the typed path, which runs entirely on the catalog and rule engine.

`pnpm check` runs formatting, typecheck, lint and every test (unit and end-to-end against a real
Postgres) across the monorepo.

## How it's built

```
apps/mobile        Expo SDK 58 · expo-router · TanStack Query · Reanimated
apps/api           NestJS 12 on Fastify · Prisma 7 · Postgres
packages/contracts zod schemas: the only source of API types, shared by both apps
```

**API.** Each module (`identity`, `profile`, `meals`, `today`, `reports`, `assistant`) has four
layers. Dependencies point inward:

- `domain`: pure TypeScript, no framework (targets, the food parser, the streak, biomarker ranges);
- `application`: use cases that depend on ports (interfaces), injected by token;
- `infrastructure`: Prisma repositories, the Gemini adapters, cross-module adapters;
- `interface`: thin controllers. They parse, call one use case, then return.

Modules reach each other only through their `index.ts`. Today, for example, reads plans and meals
through its own `PlanSource` and `MealHistory` ports, with adapters over the profile and meals
modules.

**App.** expo-router routes are one line each. The work lives in `src/features/<name>`:

- `api`: queries and mutations;
- `model`: pure, tested state, such as the meal-capture reducer and the report draft;
- `hooks`, `components` and `screens`;
- `copy.ts`: every user-facing string.

`src/shared` holds the design system and never imports a feature.

**Patterns, each used where it removes a real branch:**

- **Strategy:** a registry of goal strategies (lose weight, build strength…) for targets.
- **Chain of Responsibility:** the ordered first-match rules behind the Today brief.
- **Decorator:** one retry around the food recognizer.
- **Null Object:** stands in when no AI key is set, so no caller ever checks for a key.
- **Reducer state machine:** meal capture.

Decisions are recorded in [`docs/adr`](docs/adr) and in the plan.

## AI and privacy

- **AI reads, data counts.** The model only recognises foods and copies numbers off a report.
  Nutrition comes from the catalog. Report status, ranges and food levers come from a curated
  biomarker table. Two people with the same plate or the same LDL always get the same answer.
- **No personal data goes to the AI.** Never your name, phone or profile. Ask sees today's numbers
  and food names only. Typed meal words go to the AI only when you tap "Estimate these with AI",
  and only the words the catalog didn't know.
- **Safety first.** Questions that suggest distress or a medical emergency get fixed,
  human-written replies (Tele-MANAS 14416, emergency 112) before any AI call. Reports say "Not a
  diagnosis", and results past critical lines ask you to see a doctor soon.
- **No OTP.** Sign-in is a phone number only, as the brief asked. See
  [ADR 0002](docs/adr/0002-phone-number-identity-without-otp.md) for what this does and doesn't
  protect.

## Cut, on purpose

- **Wearables, workouts and step counts:** the brief warns about scope, and they don't serve the
  four flows.
- **A chat history for Ask:** one grounded answer beats a scrolling transcript for "what should I
  eat tonight?".
- **Barcode scanning:** Indian home food rarely has a barcode.
- **Background jobs for reports:** the person waits on the confirm step anyway.

## Docs

- [`docs/PLAN.md`](docs/PLAN.md): the product plan, flows, edge cases and decision log
- [`docs/DESIGN.md`](docs/DESIGN.md): the "Sage & Linen" design system
- [`docs/RULES.md`](docs/RULES.md): engineering rules
