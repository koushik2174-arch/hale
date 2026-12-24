# Hale

Hale is a personal health assistant I built in two days. You log a meal by photo, voice or a few
typed words, get calorie and protein targets from your own goal, upload a blood report and see it
change what you should eat. Every day it tells you one clear thing to do next.

It runs on Android, iOS and the web from one Expo codebase, talking to a NestJS API on Postgres.

## Try it

- **Android app:** [Hale.apk](https://github.com/koushik2174-arch/hale/releases/download/v1.0.0/Hale.apk) (33 MB). Open it on the phone and allow the install once.
- **Demo video, one minute:** [Hale-demo.mp4](https://github.com/koushik2174-arch/hale/releases/download/v1.0.0/Hale-demo.mp4)
- **Live API:** https://hale-api-cyl9.onrender.com/health, running on Render's free plan with Neon Postgres. The first request after a quiet spell can take up to a minute while it wakes.

## What works

| Flow                | What you do                                                   | What Hale does                                                                                                                                                                  |
| ------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Get my plan         | Enter a phone number and answer up to 8 short questions       | Works out calories, protein, carbs, fat and fibre for your goal, and explains why in plain words                                                                                |
| Log a meal          | Snap it, say it ("2 roti, dal and a bowl of curd") or type it | Splits it into foods, counts them from an Indian food catalog, shows a range, and lets you adjust portions in katori, pieces and cups                                           |
| Understand a report | Upload a lab PDF or photo, or type the values                 | Reads the results, flags what needs a look, shows the trend since your last report, and offers a carb budget, fat budget or fibre goal that Today then tracks                   |
| Today               | Open the app                                                  | One brief ("Protein's at 21 of 100 g. Dal, paneer or curd at the next meal closes the gap."), rings, the week, a kind streak, Ask Hale, and reminders only if you forgot a meal |

Every screen has its own loading, empty, error, offline and success state. The log sheet is a
bottom sheet on phones, a centred modal on tablets and a side panel on desktop.

## Run it locally

You need Node 22.12 or newer and pnpm 12.

```sh
pnpm install
cp apps/api/.env.example apps/api/.env
pnpm --filter @hale/api db:start     # embedded Postgres on :5433, leave it running
pnpm --filter @hale/api db:deploy    # apply migrations
pnpm --filter @hale/api dev          # API on :3000
pnpm --filter @hale/mobile start     # Expo: press w for web, a for Android
```

AI is optional. Put a free Gemini key in `apps/api/.env` as `GEMINI_API_KEY` to turn on photo and
voice logging, report reading and Ask. Without it those features say they're off and offer the
typed path, which runs fully on the food catalog and the rule engine.

`pnpm check` runs formatting, typecheck, lint and every test (unit, plus end-to-end against a real
Postgres) across the repo. CI runs the same thing on every push.

> This is a demo build. Sign-in has no OTP, so anyone who types your number gets your account.
> Please don't enter real health data.

## Layout

```
apps/mobile         Expo SDK 58, expo-router, TanStack Query, Reanimated
apps/api            NestJS 12 on Fastify, Prisma 7, Postgres
packages/contracts  zod schemas shared by both apps
docs/               plan, design system, engineering rules, ADRs
```

## Architecture decisions, and why

One line each. The longer reasoning lives in [`docs/PLAN.md`](docs/PLAN.md) and [`docs/adr`](docs/adr).

### Overall

- **One monorepo with pnpm workspaces:** the app, the API and the shared types change together, so they should live and be tested together.
- **Expo for Android, iOS and web:** one codebase gets me all three, and the brief gives a bonus for running on both mobile and desktop.
- **NestJS on Fastify:** I get dependency injection and modules out of the box, and Fastify is quicker than Express for the same code.
- **Postgres with Prisma:** the data is relational (people, plans, meals, reports), and Prisma gives typed queries and plain SQL migrations.
- **A shared `@hale/contracts` package of zod schemas:** the API and the app can't drift apart when both read their types from the same place.
- **TypeScript strict, no `any`, no casts to silence errors:** most of my bugs in a rush come from types I lied about.

### API

- **Each module has four layers (domain, application, infrastructure, interface):** the business rules stay testable without a server, a database or an AI.
- **Dependencies only point inward, and lint enforces it:** a rule that only lives in a README gets broken by day three.
- **Use cases depend on ports (interfaces) injected by token:** swapping Gemini, Prisma or the OTP check later means writing a new class, not editing old ones.
- **Modules only talk through each other's `index.ts`:** Today reads plans and meals through its own ports, so it never reaches into another module's internals.
- **Controllers are thin (parse, call one use case, return):** HTTP details stay out of the logic, and the logic stays out of HTTP.
- **Typed domain errors mapped to problem+json with stable codes:** the app picks the right message from a code instead of guessing from text.
- **Env is validated with zod at boot:** a missing secret should stop the server at start, not break a request at 2 am.
- **Meals are analyse-then-confirm, and nothing is saved until you confirm:** an AI guess should never land in your log without you seeing it.
- **Saving a meal takes an idempotency key:** a double tap or a retry on a flaky network won't log lunch twice.
- **Targets are versioned by date:** if your plan changes today, last week still shows the targets you had last week.
- **Targets use Mifflin-St Jeor with a goal strategy on top (Strategy):** it's the most accurate of the common formulas, and each goal (lose, maintain, build) is its own small class.
- **`GET /v1/today` returns the whole home screen in one call:** the first screen you open should be one round trip, not five.
- **The Today brief comes from an ordered rule list, not from the AI (Chain of Responsibility):** it's free, instant, testable, and says the same thing twice for the same day.
- **A default rate limit on every route, tighter on sign-in, Ask and meal analysis:** those are the ones someone could hammer, and the last two cost AI calls.

### AI

- **The AI reads, the data counts:** the model only recognises foods and copies numbers off a report, while nutrition and lab ranges come from curated tables, so the same plate or the same LDL always gets the same answer.
- **Gemini's free tier for photos, voice, reports and Ask:** it was the only free tier I found with enough daily requests and structured JSON output.
- **AI output is validated with zod like any other input:** a model can return anything, so I treat it like an untrusted form.
- **When there's no key, a stand-in class says "AI is off" (Null Object):** no caller ever checks whether a key exists, and every flow has a typed fallback.
- **One automatic retry around food recognition (Decorator):** free tiers fail now and then, and one retry fixes most of those without the caller knowing.
- **Report reading is one request, not a background job:** you wait on the check-the-values step anyway, so a queue would add parts without saving any time.
- **A 14-marker biomarker catalog decides status and meaning:** unknown markers are shown as printed, never judged by a model.
- **Report levers are only things meals can actually track (carb budget, fat budget, fibre goal):** iron, B12 and vitamin D get food tips and "ask your doctor" instead of fake tracking.
- **Distress or emergency words get fixed, human-written replies before any AI call:** a health app shouldn't let a model improvise in that moment.

### Privacy

- **Your name and phone number never go to an AI provider:** free tiers may train on what they receive.
- **Typed meal words go to the AI only when you tap "Estimate these with AI":** and even then only the words the catalog didn't recognise.
- **Report pages go to the AI as uploaded, but only results are stored:** redacting a printed name on the phone isn't reliable, so the prompt and the schema have no place for identity, and "Type values instead" keeps the whole flow off the AI.
- **Phone number sign-in without OTP, behind an `IdentityVerifier` port:** the brief asked for no OTP, and real OTP later is one new class ([ADR 0002](docs/adr/0002-phone-number-identity-without-otp.md)).
- **A 30-day token kept in SecureStore on the phone:** you stay signed in across restarts without the token sitting in plain storage.

### App

- **expo-router routes are one-liners, and the real code lives in `src/features/<name>`:** each feature keeps its API calls, state, hooks, screens and copy together.
- **Features import each other only through `index.ts`, and `src/shared` never imports a feature:** the design system stays reusable and features stay swappable.
- **TanStack Query for server data, small zustand stores for local data (session, onboarding answers, reminder settings):** server state needs caching and retries, local state needs to be tiny and persisted.
- **Meal capture is a reducer state machine:** photo, voice and text share one flow with clear states, so you can't end up half-logged.
- **Late results are dropped with a session counter:** if you cancel and start again, an old AI answer can't overwrite the new one.
- **One `AdaptiveSheet` that's a bottom sheet, a centred modal or a side panel by screen width:** the brief asked for it, and every flow gets it for free.
- **Every string lives in the feature's `copy.ts`, with rules (short, a number then a next step, no "bad" or red "over"):** words decide whether a health app feels kind or naggy.
- **Reminders are local notifications, at most two a day and only for a meal you haven't logged:** a nudge that fires after you've eaten is just noise.
- **Notification permission is asked after your first log, not during onboarding:** people say yes once they've seen why it helps.
- **A light "Sage & Linen" theme with two fonts, flat colour and no gradients:** it should feel calm and specific, not like a template ([`docs/DESIGN.md`](docs/DESIGN.md)).
- **No Skia, Lottie, moment or lodash:** the brief grades bundle size, and Reanimated covers the motion I need.

### Process

- **Every step went typecheck, lint, tests, then an independent review agent, then one commit:** small checked steps are faster than a big cleanup at the end.
- **Conventional Commits with a scope:** the history reads like a changelog.
- **Decisions are written down as ADRs and next to each build step in the plan:** a reviewer, or me in a month, can see why and not only what.

## Cut on purpose

- **Wearables, workouts and step counts:** the brief warns about scope, and they don't serve the four flows.
- **A saved chat history for Ask:** one grounded answer is more useful for "what should I eat tonight?" than a scrolling transcript.
- **Barcode scanning:** most Indian home food doesn't have a barcode.
- **Background jobs for reports:** explained above.

## Docs

- [`docs/PLAN.md`](docs/PLAN.md): product plan, flows, edge cases and the decision behind each build step
- [`docs/DESIGN.md`](docs/DESIGN.md): the "Sage & Linen" design system
- [`docs/RULES.md`](docs/RULES.md): engineering rules
- [`docs/adr`](docs/adr): architecture decision records
