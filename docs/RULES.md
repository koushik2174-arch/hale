# Engineering rules

These rules exist so the codebase reads like one person's deliberate design. The `step-auditor`
agent checks every step against them.

## 1. Architecture

### Backend (`apps/api`, NestJS 12 on Fastify)

Each domain module has four layers. Imports only point inward (down this list).

```
interface/       HTTP controllers, request/response mapping. Thin.
infrastructure/  Prisma repositories, AI provider adapters, file storage. Implements ports.
application/     Use cases (one class per user intention) + port interfaces they need.
domain/          Entities, value objects, pure domain services, domain events. Zero dependencies.
```

- A use case is named after what the user wants: `AnalyzeMealPhoto`, `ConfirmMeal`, `IdentifyByPhone`.
- Ports are TypeScript interfaces plus an injection token (`MEAL_REPOSITORY`). Use cases never import
  Prisma, Fastify or an AI SDK.
- Modules talk through exported application services or domain events — never another module's repository.
- Errors: domain throws typed errors (`NotFoodError`); one exception filter maps them to
  `application/problem+json` with a stable `code`. Never leak stack traces.
- Config is validated with zod at boot; the app refuses to start with bad env.
- Every create endpoint accepts an `Idempotency-Key` header.

### Mobile (`apps/mobile`, Expo SDK 58)

```
src/app/              expo-router routes only — import a screen, render it.
src/features/<name>/  api/ (query + mutation hooks), components/, screens/, model/ (pure logic), copy.ts, index.ts
src/shared/ui/        design system primitives (no business logic)
src/shared/theme/     tokens — the only place a hex value may appear
src/shared/lib/       http client, storage, haptics, permissions
```

- Inside a feature, imports are relative (`./`, `../`). Across folders, use the `@/` alias; another
  feature only as `@/features/<name>` (its `index.ts`). Lint enforces all three.
- Components don't fetch; hooks do. Screens compose hooks and components.
- Server state = TanStack Query. Client state = small Zustand stores. No prop drilling past two levels.
- Platform differences sit behind one component or function (`AdaptiveSheet`, `tokenStorage`), never as
  `Platform.OS` checks scattered through screens.

### Contracts (`packages/contracts`)

- Every request/response body is a zod schema here; both apps infer their types from it.
- Changing a contract is a deliberate, separate commit.

## 2. SOLID, applied

- **S** — one reason to change per class/file. A file over ~200 lines is a smell to justify.
- **O** — new behaviour = new class (a new goal strategy, a new AI provider), not a new `if` branch.
- **L** — every port implementation (real or fake) honours the same contract and errors.
- **I** — small ports: `MealRecognizer` does one thing; no "AiService" god interface.
- **D** — use cases depend on ports; Nest wires concrete adapters in the module.

## 3. Patterns we use (and only where they earn it)

- Strategy — goal-based target calculation (lose / gain / maintain / improve-marker).
- Chain of responsibility — nutrition resolution: food catalog → AI estimate.
- Adapter + Decorator — AI providers; retry / timeout / fallback wrap any provider.
- Observer — domain events (`MealLogged` → streak, daily score).
- Repository — persistence behind ports.

## 4. TypeScript

- `strict`, `noUncheckedIndexedAccess`. No `any`. No `as` to silence the compiler (narrow with zod or guards).
- Prefer `readonly` data and pure functions in domain/model code.
- Dates: store UTC instants plus the user's IANA timezone; "which day" is always computed in the user's zone.

## 5. Testing

- Test runner is Vitest everywhere (the contracts package is ESM-only, which Jest handles poorly).

- Unit: calculators, resolvers, unit conversion, insight rules, streaks, AI-output parsing.
- API e2e: auth, meals, today, reports — with a fake AI provider. No live AI calls in CI.
- Mobile: unit tests for pure model code; component tests for key states where cheap.

## 6. UX & copy (enforced in review)

- Every screen: loading (skeleton), empty, error (with retry), offline, success.
- Copy: ≤ 20 words, a specific number then a next step, say why. Never "bad", "cheat", "failed",
  red "over", or exclamation marks. Strings live in the feature's `copy.ts`.
- See `docs/DESIGN.md` for the anti-slop list.

## 7. Git

- Conventional Commits with a scope (`feat(meals): add analyze endpoint`).
- One logical change per commit; checks green before committing; never commit secrets.

## 8. Performance & bundle

- No Skia, Lottie, moment, lodash or full icon packs. Icons imported one by one.
- Images resized to ≤ 1024 px on device before upload.
- Release APK: arm64-only, R8, shrink resources, compressed native libs. Target < 35 MB.
