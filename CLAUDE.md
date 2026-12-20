# Hale — working rules

Hale is a personal health assistant: effortless meal logging (photo / voice / text), goal-based targets,
lab reports that change the plan, and a proactive daily brief. Read `docs/PLAN.md` for the approved
product plan and `docs/RULES.md` for the full engineering rules. This file is the short version.

## Non-negotiables

- Never write the hiring company's name or the brief's sample assistant name anywhere. The product is **Hale**.
- Light theme only ("Sage & Linen", see `docs/DESIGN.md`). No neobrutalism, no dark default.
- No AI-slop UI: no decorative gradients (the seed orb is the only exception) or glassmorphism, no emoji headings, no icon-in-circle grids, no "✨ AI" badges,
  no generic wellness copy. The assistant orb is the only AI signal.
- Work in small steps. Each step: typecheck + lint + tests green → `step-auditor` agent PASS → one commit.

## Layout

- `apps/mobile` — Expo SDK 58 (Android, iOS, web). expo-router routes are thin; code lives in `src/features/<name>` and `src/shared`.
- `apps/api` — NestJS 12 (Fastify). Modules in layers: `domain` → `application` → `infrastructure` → `interface`.
- `packages/contracts` — zod schemas shared by both apps. The only source of API types.

## Architecture rules

- Dependencies point inward. `domain` imports no framework, ORM or SDK. Use cases depend on ports (interfaces), injected by token.
- Controllers and screens are thin: parse → call one use case / hook → render/return.
- A feature imports another feature only through its `index.ts`. Shared code never imports features.
- Validate at every boundary: HTTP input, AI output, storage reads.
- No personal data (name, phone) is ever sent to an AI provider.
- Use a design pattern only when it removes a real conditional or dependency; say why in a comment or ADR.

## Code style

- TypeScript strict; no `any`, no `as` casts to silence errors, no non-null `!` in domain code.
- Name things for the domain (`MealDraft`, `DailyTargets`), not for the tech (`DataManager`).
- All user-facing strings live in a feature `copy.ts`. Copy: ≤ 20 words, a number then a next step,
  never "bad", "cheat", "failed", red "over", or exclamation marks.
- Every screen handles loading, empty, error, offline and success states.

## Commits

- Conventional Commits with a scope: `feat(meals): …`, `fix(api): …`, `chore(repo): …`.
- One logical change per commit. Never commit `.env` or secrets.
