# Design system — "Sage & Linen"

A calm kitchen-garden morning: warm, grounded, trustworthy. Light theme only.

## Why this direction

- Sits between hospital blue (too cold for daily food logging) and fitness neon (too loud for lab data).
- Green reads as health and growth everywhere; linen is easier on the eyes than pure white on budget LCDs.
- Marigold is a small, warm accent with a positive cultural read in India and a neutral one elsewhere.

## Colour tokens

| Token       | Hex     | Use                                                      |
| ----------- | ------- | -------------------------------------------------------- |
| `bg`        | #FAF7F2 | app background (linen)                                   |
| `surface`   | #FFFFFF | cards, sheets                                            |
| `fill`      | #F1ECE3 | chips, inputs, tracks                                    |
| `text`      | #1E2A23 | primary text (13.9:1 on bg)                              |
| `textMuted` | #5E6B63 | secondary text (5.2:1)                                   |
| `border`    | #E6E0D6 | hairlines only where needed                              |
| `primary`   | #2F6B4F | sage — CTAs, rings (white text 6.3:1)                    |
| `accent`    | #F2A93B | marigold — celebration and delight only, dark text on it |
| `success`   | #287A51 | positive values (4.9:1 on bg)                            |
| `warning`   | #9A5A09 | borderline values (5.1:1)                                |
| `attention` | #B4492B | out-of-range values (never "danger red")                 |
| `protein`   | #6A5ACD | violet — always with a text label                        |
| `carbs`     | #3A9FC4 | sky                                                      |
| `fat`       | #E26D5A | coral                                                    |

Macro colours are for graphics only (≥ 3:1), never for text. Rules: no green/brown dots for food (they mean veg / non-veg in India). Going over a target never turns red.

## Type

- **Fraunces 600** — display only: greeting, plan numbers, ring centre.
- **Plus Jakarta Sans 400 / 600** — everything else.
- Scale: 34 / 28 / 22 / 17 / 15 / 13. Numbers use tabular figures.

## Shape, space, depth

- Spacing on a 4-pt grid: 4, 8, 12, 16, 20, 24, 32, 48. Screen gutter 20.
- Radius 8 / 12 / 16 / 24; sheet tops 28; chips and CTAs are pills.
- Cards have no border; warm shadow `#2B2418` at 6% (y 4, blur 12). Sheets 12% (y 8, blur 28).

## Motion & haptics

- Press 120 ms (scale 0.97); fades 200 ms; sheets 350 ms spring (damping 20, stiffness 200);
  ring fill 800 ms ease-out-cubic; list stagger 40 ms. Reduced motion → crossfades.
- Haptics: selection tick on chips; light impact on shutter and hold-to-talk; success on meal saved,
  goal hit, streak milestone. Never on scroll or recoverable errors.

## Assistant presence

- The **seed orb**: 2–3 SVG radial gradients animated with Reanimated. Idle breathes (4 s), listening
  follows mic level, thinking swirls (1.2 s), done settles. It is the only "AI" visual in the app.

## Adaptive surfaces

- `< 600` wide: bottom sheet (snap 50 / 90 %, handle, keyboard-aware, swipe/back to close).
- `600 ≤ w < 1024`: centred modal, max width 560.
- `≥ 1024`: Ask and meal detail open as a 400 px right side panel; Esc closes; focus is trapped.

## Anti-slop list (a screen with any of these does not ship)

- Purple/blue gradients, glassmorphism, neon glows, decorative blobs.
- "✨ AI-powered" badges or sparkle icons; the orb is the only AI signal.
- Emoji in headings; icon-in-a-circle feature grids; three equal cards in a row.
- Centred-everything layouts; boxes around every element; more than one accent moment per screen.
- Generic copy ("Track your wellness journey"). Use real numbers and real dishes ("2 rotis, dal").
- Stock illustrations or 3D characters.
- Before committing a screen, compare it side by side with a real app we respect
  (Oura, MacroFactor, Gentler Streak). If ours looks like a template, redo it.
