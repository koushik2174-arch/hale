/** "Sage & Linen". Contrast ratios are against `bg`; see docs/DESIGN.md. */
export const colors = {
  bg: '#FAF7F2',
  surface: '#FFFFFF',
  fill: '#F1ECE3',
  text: '#1E2A23',
  textMuted: '#5E6B63',
  border: '#E6E0D6',
  primary: '#2F6B4F',
  onPrimary: '#FFFFFF',
  accent: '#F2A93B',
  onAccent: '#1E2A23',
  success: '#287A51',
  warning: '#9A5A09',
  attention: '#B4492B',
  /** Macro colours: graphics only, never text. */
  protein: '#6A5ACD',
  carbs: '#3A9FC4',
  fat: '#E26D5A',
  /** Behind sheets and modals: the text colour at 32 %. */
  scrim: 'rgba(30, 42, 35, 0.32)',
} as const;

export type ColorToken = keyof typeof colors;

/** Colours text may use. Accent, surfaces and macro colours fail contrast as text. */
export type TextColor = Extract<
  ColorToken,
  'text' | 'textMuted' | 'primary' | 'onPrimary' | 'onAccent' | 'success' | 'warning' | 'attention'
>;
