/** Durations and springs from docs/DESIGN.md. Reduced motion swaps movement for crossfades. */
export const motion = {
  pressMs: 120,
  sheetMs: 350,
  pressScale: 0.97,
  fadeMs: 200,
  ringFillMs: 800,
  staggerMs: 40,
  sheetSpring: { damping: 20, stiffness: 200 },
  /** Ease-out for UI that enters; never ease-in on an element the person is watching. */
  easeOut: [0.23, 1, 0.32, 1] as const,
  /** Ring fill: 800 ms ease-out-cubic. */
  ringFillEasing: [0.33, 1, 0.68, 1] as const,
  /** The seed orb: idle breathing and the "thinking" swirl. */
  orb: { breatheMs: 4000, thinkMs: 1200 },
} as const;
