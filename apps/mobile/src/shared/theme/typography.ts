import type { TextStyle } from 'react-native';

/** Font family names as registered by useFonts in the root layout. */
export const fonts = {
  display: 'Fraunces_600SemiBold',
  body: 'PlusJakartaSans_400Regular',
  bodyStrong: 'PlusJakartaSans_600SemiBold',
} as const;

/**
 * The type ramp: 34 / 28 / 22 / 17 / 15 / 13. Fraunces is for display moments only
 * (greeting, plan numbers, ring centre); everything else is Plus Jakarta Sans.
 */
export const type = {
  /** The one big number on a screen, e.g. the plan reveal's calories. */
  hero: { fontFamily: fonts.display, fontSize: 64, lineHeight: 70, letterSpacing: -1 },
  display: { fontFamily: fonts.display, fontSize: 34, lineHeight: 40, letterSpacing: -0.5 },
  title: { fontFamily: fonts.display, fontSize: 28, lineHeight: 34, letterSpacing: -0.3 },
  heading: { fontFamily: fonts.bodyStrong, fontSize: 22, lineHeight: 28 },
  body: { fontFamily: fonts.body, fontSize: 17, lineHeight: 24 },
  bodyStrong: { fontFamily: fonts.bodyStrong, fontSize: 17, lineHeight: 24 },
  callout: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21 },
  calloutStrong: { fontFamily: fonts.bodyStrong, fontSize: 15, lineHeight: 21 },
  caption: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18 },
} as const satisfies Record<string, TextStyle>;

export type TypeVariant = keyof typeof type;
