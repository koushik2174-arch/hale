/** 4-pt grid. `gutter` is the screen edge padding. */
export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 48,
  gutter: 20,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  sheet: 28,
  pill: 999,
} as const;

/** Warm shadows (#2B2418), never grey. */
export const shadows = {
  card: '0px 4px 12px rgba(43, 36, 24, 0.06)',
  sheet: '0px 8px 28px rgba(43, 36, 24, 0.12)',
  /** A selected segment lifting off its track. */
  lift: '0px 1px 3px rgba(43, 36, 24, 0.12)',
} as const;
