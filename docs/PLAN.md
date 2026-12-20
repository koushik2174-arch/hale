# Hale — approved product, design & architecture plan

## 1. What I understood

- **The brief:** a health PA. Logging takes no effort (snap, speak or type). Targets come from a personal goal. Lab reports get explained and change the plan. The assistant does the heavy lifting.
- **Grading:**
  - 70% product: working flows, UX, mobile vs desktop patterns, edge cases, small bundle.
  - 30% code: architecture, SOLID.
  - 3–4 great flows beat 10 screens.
- **Hard rules:**
  - Our own name, and neither the company's name nor the sample assistant's name anywhere.
  - Light theme, no neobrutalism.
  - Expo + Node TS + Postgres, and a free LLM.
  - Public repo with clean commits and a README; APK; Loom.
- **Your additions:**
  - Phone-number entry with no OTP.
  - Plan first, then small validated steps, watched by a monitor agent.
- **The real test is the PA analogy.** The user only confirms and decides; the app collects, counts, filters and reminds.

## 2. Product in one line

- "You eat, it counts. You upload, it explains. It notices, it nudges."
- **Personas:**
  - Riya, 28, desk job: wants to lose 6 kg; quit calorie apps in week 2 because logging was a chore.
  - Arjun, 41: HbA1c 6.1 and LDL 165. His doctor said "eat better" and he doesn't know what that means at dinner.
- **Success:** a meal logged in under 10 seconds; at least 2 meals logged on at least 5 days a week; the user always knows the ONE next thing to do and why.

## 3. The 4 core flows: one daily loop of plan → log → understand → nudge

1. **Get my plan.** Phone → about 8 one-tap questions → plan reveal with calories, protein, and the WHY in plain words.
2. **Log a meal in seconds.** Snap, hold-to-talk, type, or one-tap "your usual?" → editable result → "what this means for today".
3. **Understand my report.** Upload a photo or PDF → "3 need a look, 15 look good" → plain-language cards. Accepting a "focus" (e.g. a saturated-fat budget for LDL) makes it a tracked target in daily meals. This is the differentiator: research found no app that connects lab flags to daily food logging.
4. **Today with my PA:**
   - A brief card with one thing to do today.
   - A next-best action, rings and a meal timeline.
   - A kind streak.
   - An Ask sheet for questions.
   - At most 2 nudges a day, and only if you forgot.

## 4. Scope

- **P0 (demo-critical):**
  - Phone entry, onboarding and the plan reveal.
  - Meal capture: photo, voice, text and usuals, with edit and delete.
  - Today.
  - Report → focus areas.
  - Ask sheet with grounded answers.
  - Streak with a freeze (any logged meal counts; one automatic freeze a week), and the day-complete moment.
  - Local nudges.
  - AdaptiveSheet.
  - Offline-safe cache.
  - 2 seeded demo profiles.
- **P1:**
  - Progress: week bars, weight trend, badges.
  - Desktop 2-pane layout with a side panel.
  - Sunday recap.
  - Log a meal from inside Ask.
  - Report → "3 questions for your doctor", shared on WhatsApp.
- **Cut, with reasons in the README:**
  - Wearables, workouts and steps (the brief warns about scope).
  - Water, barcode scanning, recipes, social.
  - Dark mode, real OTP, Hindi UI.

## 5. Screen by screen

Labels are drafts. All copy lives in a per-feature `copy.ts`. Voice: 20 words at most, a number followed by a next step. Never use "bad", "cheat", "failed", red "over", or exclamation marks.

**Phone entry**

- "Your health, handled." / "Enter your number to start. No OTP, no password."
- +91 prefix and the number pad opens by itself. Continue turns on at 10 valid digits.
- Returning user → "Welcome back, Riya" → Today.
- "Just exploring? Try a demo profile" fills a seeded number.

**Onboarding**

- One question per screen, with a progress bar. Under 60 seconds. Resumes if the app is killed.
- The assistant orb says hi in one line. Then it asks, in order:
  1. Name.
  2. Main goal: Lose weight / Build strength / Eat better / Improve a health marker.
  3. "Why does this matter to you?" (one line, quoted back later in nudges).
  4. Sex, age, height and weight, with unit toggles.
  5. Target and pace, with a live "around 72 kg by 14 Mar".
  6. Activity, as cards with examples.
  7. Food style: veg / egg / non-veg / vegan.
  8. "Have a recent blood report?" Now / Later.
  9. Notification priming: "I'll only nudge when you forget."
- **Plan reveal:**
  - Numbers count up.
  - "Why these numbers" explains BMR × activity − deficit in 2 lines.
  - 3 first habits, each with a reason.
  - The plan stays editable.
- **Guards:**
  - Under 18 or pregnant → gentle stop with a doctor note. Age is also enforced by the API; pregnancy is screened in the app only and never sent or stored.
  - Target BMI under 18.5 is refused.
  - Calories never go below 1,200 (women) / 1,500 (men).

**Today**

- **Header:** greeting, a week strip (swipe to past days), streak chip.
- **Brief card:** orb, 1–2 lines and one action chip, e.g. "Protein's at 52 g. A dal or paneer dinner gets you to 90."
- **Rings:** calories outside, protein inside. A focus mini-bar appears only when a report focus is active. Going over never turns the ring red; it shows a darker shade with "+120".
- **Next best action:** knows the time of day, e.g. "Lunch not logged. Your usual dal-rice? Log it".
- **Meal timeline:** each slot shows its photo thumbnail and kcal. Empty slots invite a log.
- **Capture dock:** Snap · Hold to talk (WhatsApp-style, slide to cancel) · Type.
- **Day 1:** "Nothing logged yet. Snap breakfast, it takes about 5 seconds."

**Capture → result sheet**

- **Scanning:** the photo stays on screen while a soft sweep runs and staged labels change ("Spotting foods… estimating portions…").
- **Result:**
  - Items get household portion chips (½, 1, 2 katori / pieces) and steppers.
  - Totals update live.
  - Kcal show as a range ("~420–520") until the user confirms.
  - When the model is unsure, it asks one question with tap answers ("Ghee on roti? none / 1 tsp / 2 tsp"). The answer is saved as a personal default.
  - Chips change from "estimated" to "edited" once the user tweaks them.
  - "Fix result" takes a free-text correction.
  - The slot is picked from the time and can be changed. CTA: "Log it".
- **After logging:**
  - Haptic.
  - The ring animates.
  - One line of feedback ("Good protein hit. 930 kcal left today").
  - Milestones (7 / 30 days) get a celebration.

**Health (reports)**

- **Empty:** "Upload a blood report. I'll tell you what matters, in plain words."
- **Reading:** "Reading your report… found 18 markers".
- **Results come in this order:** summary → "Worth a look" → "Looking good".
  - Each card has a range gauge (low / range / high), "What it means", and "What I'll do" with an Add focus button.
  - The user confirms the extracted values before they are saved.
- **Trends:** shown when there is more than one report; otherwise "Add another report to see trends".
- **Safety:** "Not a diagnosis. Share with your doctor." Critical values get a "see a doctor soon" banner.

**Ask:** a sheet on phone, a 400 px side panel on desktop.

- Prompts drawn from context ("What should I eat for dinner?", "Is my LDL serious?").
- Short answers grounded in my data, with action chips. History is kept.
- Emergency words → a seek-care message. No diagnoses and no medication advice.

**Me:** goals (editing recalculates with the why), focus areas, nudge times, "sick / travel / festival" pause (the streak is kept), logout.

## 6. Edge cases: each gets a designed state, not just a toast

- **Permissions:** camera or mic denied → explain, open settings, fall back to gallery or typing.
- **Voice:**
  - Under 1 s → "Hold to talk".
  - Silence or noise → "Didn't catch that".
  - Backgrounded mid-recording → discard safely.
  - The transcript stays editable.
- **Photo:**
  - Not food, blurry or dark → a specific tip.
  - Many dishes → all listed.
  - Packaged food → read the label.
- **AI:**
  - 20 s timeout.
  - A 429 or bad JSON → one repair retry → the fallback provider → manual entry.
  - The user's photo or text is never lost.
- **Network:**
  - Offline → logs queue and sync later, and the cached Today stays visible.
  - A double tap is stopped by an idempotency key.
- **Data:**
  - After midnight, a meal belongs to the local date it was eaten.
  - Editing a past day recalculates only that day.
  - A single meal over 2,500 kcal → confirm.
  - Timezone stored per user.
- **Reports:**
  - Not a report, password-protected PDF, over 10 MB.
  - Unknown marker, mg/dL vs mmol/L, missing ranges (use standard ones).
  - Duplicate upload (file hash), very old date.
- **UI:**
  - Every screen designs its loading skeleton, empty, error, offline and success states.
  - Small screens, large fonts, keyboard overlap.
  - Esc and focus trapping on web.

## 7. Theme: "Sage & Linen" (recommended over Haldi & Indigo, too playful for lab data, and Clinical Mist, which feels like a hospital)

- **Colours:**
  - Background #FAF7F2, card #FFFFFF, chip #F1ECE3.
  - Text #1E2A23, secondary text #5E6B63, border #E6E0D6.
  - Primary sage #2F6B4F, with white text on it at 6.3:1.
  - Marigold #F2A93B for accent and delight only.
- **Status colours:**
  - Success #287A51, warning #9A5A09, attention #B4492B.
  - Range gauges use muted sage / amber / terracotta, always with a label such as "slightly above range".
- **Macros:** protein violet #6A5ACD, carbs sky #3A9FC4, fat coral #E26D5A. These are colour-blind-safe and always carry a text label. Never use green or brown dots, because those mean veg / non-veg in India.
- **Type:** Fraunces 600 for display numbers and greetings; Plus Jakarta Sans 400/600 for the UI (3 font files in total).
- **Shape and motion:**
  - 4-pt spacing, radius 8/12/16/24, pill chips and CTAs. Warm soft shadows and no card borders. lucide icons, imported one at a time.
  - Springs and timings: press 120 ms, sheets 350 ms, ring fill 800 ms.
  - Reduced-motion support. Haptics: selection tick on chips; light impact on shutter and hold-to-talk; success on meal saved, goal hit and streak milestones.
- **Assistant presence:** an SVG "seed" orb that breathes when idle, follows the mic level while listening, and swirls while thinking. No Lottie and no Skia.

### Anti-slop rules (your call: nothing may look AI-generated)

- No purple/blue gradients, glassmorphism, glowing blobs everywhere, or "✨ AI-powered" badges; the orb is the only AI signal.
- No emoji headings, no icon-in-a-circle feature grids, no three equal cards in a row, no centered-everything layouts.
- Hierarchy from type scale and whitespace, not boxes and borders; one accent moment per screen.
- Copy is specific (real numbers, real dishes like "2 rotis, dal"), never generic ("Track your wellness journey").
- Every screen is judged against a real app (Oura, MacroFactor, Gentler Streak) before it is committed; the auditor checks this list.

## 8. Architecture

- **Repo:** pnpm monorepo.
  - `apps/mobile`: Expo SDK 58 for Android, iOS and web.
  - `apps/api`: NestJS 12 on Fastify.
  - `packages/contracts`: zod schemas shared by both apps, the single API contract.
  - `docs/`: PRODUCT, DESIGN, ARCHITECTURE plus ADRs, and TESTING.
- **Mobile:**
  - expo-router routes stay thin.
  - `features/<name>/` holds the api hooks, components, screens, pure logic and copy for that feature.
  - `shared/ui` is the design system.
  - A feature may use only another feature's `index`.
- **Mobile state:**
  - TanStack Query, persisted with AsyncStorage: optimistic updates, and paused mutations resume when the app is back online.
  - Zustand for session and UI state.
  - react-hook-form with the contract schemas.
- **AdaptiveSheet:** one component. Under 600 wide it is a bottom sheet; 600 up to 1024 a modal; 1024 and wider a side panel. Screens never know which one they get. Test @gorhom with gesture-handler 3 on day 1; the fallback is Expo UI BottomSheet.
- **Backend:**
  - **Modules:** auth, profile-goals, meals, nutrition-catalog, reports-biomarkers, insights, assistant, ai.
  - **Layers per module:** domain (pure TS) → application (use cases) → infrastructure (Prisma 7 repositories, AI adapters) → interface (thin controllers). Dependencies only point inward.
- **AI:**
  - Ports: MealRecognizer, Transcriber, ReportExtractor, Assistant.
  - One adapter per provider. Retry, timeout and fallback are decorators. Prompts are versioned.
  - Every output is validated with zod.
  - No name or phone number is ever sent to the AI.
- **"AI recognises, data counts":**
  - The model names foods and household portions.
  - A seeded catalog of about 80 Indian and global staples computes nutrition when it has a match; otherwise the AI estimate is labelled "estimated".
  - Nutrients tracked: kcal, protein, carbs, fat, fiber, sugar, saturated fat, sodium.
- **Analyze → confirm:**
  - `POST /v1/meals/analyze` returns a draft and saves nothing.
  - `POST /v1/meals` (with an idempotency key) saves and emits `MealLogged`, which updates the streak and the daily score.
- **Endpoints and jobs:**
  - `GET /v1/today` is one call that returns the whole home view.
  - The brief and next action come from a deterministic rule engine, which is correct, free and instant. The LLM is used only where understanding is needed: photos, voice, reports and Ask.
  - A report runs as a background job (processing → ready / failed) and the app polls for it. The JobQueue port is in-process for now and can be swapped for Redis later.
- **Phone entry:** an IdentityVerifier port with a NoOtpVerifier. Real OTP later means a new class and no edits. The endpoint is rate-limited, and the app gets a 30-day JWT.
- **Cross-cutting:** env validated at boot, pino logs with a request id, problem+json errors with stable codes, throttling, OpenAPI at /docs, /health.
- **Data:**
  - Users and profile: users, profiles, goal_targets (versioned, so past days keep their old targets).
  - Food: meals and meal_items, foods.
  - Reports: reports and biomarker_results, biomarker_catalog, focus_areas.
  - Progress: daily_scores, streaks, achievements, weight_logs.
  - Ask: chat_messages.
- **Free AI** (checked today: Groq cut its free tier to 100 requests a day, and GitHub Models and Cerebras free are gone):
  - **Photos and chat:** Gemini 3.5 Flash-Lite (about 500 a day, JSON schema). Fallback: Groq qwen3.8-27b.
  - **Reports:** Gemini 3.8 Flash reading the PDF directly. Fallback: Flash-Lite.
  - **Voice:** gemini-transcribe-1 (300 a day). Fallback: Groq whisper-large-v3-turbo.
  - **Privacy:** free tiers may train on data, so personal data is stripped and the README and consent screen say so.
- **Hosting:** NestJS Docker image on Northflank Sandbox (always on, no cold start for reviewers), Neon Postgres, Cloudflare R2 for photos (presigned uploads), and the web build on Cloudflare Pages.
- **Patterns, used only where they remove a real if/else or dependency:**
  - Strategy: goal calculators.
  - Chain: catalog → AI-estimate resolver.
  - Adapter + decorator: AI providers.
  - Observer: domain events.
  - Repository.

## 9. Engineering rules (go into CLAUDE.md and docs/RULES.md)

- **Code:**
  - TS strict, no `any`. ESLint, with import boundaries enforced by lint, plus Prettier.
  - One responsibility per file. Screens and controllers stay thin.
  - Validate at every boundary: HTTP in, AI out, storage in.
- **Tests:**
  - Unit: calculators, resolvers, unit conversion, insight rules, streaks, AI parsing.
  - API end-to-end: auth, meals, today and reports, with a fake AI provider. No live AI calls in CI.
- **Commits and bundle:**
  - Conventional Commits, one logical change each. Typecheck, lint and tests are green before every commit. GitHub Actions CI.
  - Bundle: no Skia, Lottie, moment or lodash. Release APK is arm64-only with R8, shrink-resources and legacy packaging. Target: under 35 MB.

## 10. Monitor agent and skills

- **`.claude/agents/step-auditor.md`** (read-only) runs after every step with that step's scope. It checks for scope creep, layer violations, SOLID problems, missing states or edge cases, copy-rule breaks, tests, and the brief's self-evaluation questions. It returns PASS or a numbered fix list. Nothing is committed until it passes.
- **Skills I'll install** (confirmed to exist):
  - expo/skills
  - callstack react-native-best-practices
  - Anthropic frontend-design
  - vercel-labs react-native-guidelines + web-design-guidelines

## 11. Build order

Each step goes: checks → auditor → commit → a short update to you.

ESLint (typescript-eslint + import-boundary rules) arrives with the first package in step 3, and each package extends the shared config.

1. **Setup:** git, monorepo, lint/CI, CLAUDE.md, docs, the auditor agent, skills.
2. **Phase-1 feedback pack** to send the reviewers on WhatsApp: a one-page direction plus low-fi wireframes. The brief asks to discuss chat-vs-cards early.
3. **Foundations:**
   - API: config, Prisma schema and migrations, auth, profile and the target calculator, with tests.
   - Mobile: tokens, primitives, AdaptiveSheet, navigation shell, phone screen.
4. **Flow 1:** onboarding and the plan reveal, end to end.
   - Decision (step 4): onboarding questions 8 (recent blood report?) and 9 (notification priming)
     move to where they are acted on. The report offer appears on Today and Health until a report
     exists (step 7). Notification permission is asked the first time a nudge would help (step 6),
     not up front. This keeps onboarding to 7–8 questions and asks for permission in context.
5. **Flow 2:** AI ports and the Gemini adapter, food catalog, analyze/confirm, camera/voice/text/usuals, and the result sheet.
6. **Flow 4:** the Today endpoint, the rule-engine brief and next action, rings, timeline, streak, nudges, Ask.
   - Decision (step 6): Ask is one question and one answer, not a saved chat. History, action chips and
     report-aware prompts wait for step 7 (reports), when there is more context worth keeping.
     Distress and emergency words get fixed, human-written replies before any AI call.
   - Decision (step 6): nudges are local notifications (lunch 14:30, dinner 21:30, only if that meal
     isn't logged, at most 2 a day), offered once after the first log. Browsers don't get them.
7. **Flow 3:** report upload job, extraction, normalisation, focus areas, Health screens.
   - Decision (step 7): reading is a request, not a background job. The person waits on the
     confirm step anyway, and nothing is saved until they check the values, so a job queue would
     add moving parts without saving them time.
   - Decision (step 7): the AI only copies names, numbers, units and lab ranges off the page.
     A curated catalog of 14 common markers does units, sex-specific ranges, status, critical
     flags and meanings. Unknown markers are shown as printed, not judged.
   - Decision (step 7): focus areas are the levers Hale can track honestly with the nutrients
     meals already carry: a fat budget (25% of energy), a carb budget (45%) and a fibre goal
     (30 g). Iron, B12 and vitamin D get food tips and "ask your doctor", not fake tracking.
   - With no AI key, "Type values instead" fills the same confirm step from a common panel.
   - Decision (step 7), privacy: a lab page carries the patient's printed name, and redacting
     a PDF or photo on the phone isn't reliable. So the page goes to the AI as uploaded, with
     nothing from the profile added. The prompt forbids identity fields, the response schema
     has no place for them, and only result rows are stored. The upload sheet says so, and
     "Type values instead" keeps the whole flow off the AI.
   - Decision (step 7): one report, one request. A password-protected PDF is caught on the
     server before any AI call. The same report saved twice (same date, same results) is
     refused. The phone checks size at 8 MB, under the 11 MB request cap.
8. **Desktop layout, delight pass, and the edge-case pass** against section 6.
9. **User-like testing:** run the 2 personas on an Android device and on desktop web, and log every bug in TESTING.md.
10. **Ship:** seed demo profiles, deploy, build the APK, write the README with decisions and cuts, record the Loom.

- **Timing:** day 1 covers steps 1–5; day 2 covers steps 6–10.

## 12. Decisions taken at kick-off

- Name: **Hale** (short, means "healthy", works as the assistant's name).
- Hosting: decided at the ship step (Northflank Sandbox preferred; Render + keep-alive as fallback).
- AI keys: read from env; the README explains how to add a free Gemini key.
- The Phase-1 feedback pack is prepared before UI code (build step 2).
