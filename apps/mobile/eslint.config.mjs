import reactHooks from 'eslint-plugin-react-hooks';
import { base } from '../../eslint.config.mjs';

/**
 * Mobile layering (docs/RULES.md):
 * - inside a feature, imports are relative (./, ../); across folders, use the @/ alias, so the
 *   rules below can see every cross-folder import;
 * - a feature reaches another feature only through its index.ts (@/features/<name>);
 * - shared code never imports features;
 * - hex colours live only in src/shared/theme.
 */
const CLIMBING_RELATIVE = {
  group: ['../../*'],
  message: 'Use the @/ alias across folders; relative imports stay inside one feature.',
};
const OTHER_FEATURE_INTERNALS = {
  regex: String.raw`^@/features/[\w-]+/.+`,
  message: 'Import another feature only through its index.ts (@/features/<name>).',
};
const ANY_FEATURE = {
  regex: String.raw`(^|/)features(/|$)`,
  message: 'Shared code never imports features.',
};
const HEX_LITERAL = {
  selector: String.raw`Literal[value=/^#[0-9a-fA-F]{3,8}$/]`,
  message: 'Colours come from @/shared/theme tokens.',
};

export default [
  { ignores: ['.expo/**', 'dist/**', 'android/**', 'ios/**', 'expo-env.d.ts'] },
  ...base,
  reactHooks.configs.flat['recommended-latest'],
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [CLIMBING_RELATIVE, OTHER_FEATURE_INTERNALS] },
      ],
      'no-restricted-syntax': ['error', HEX_LITERAL],
    },
  },
  {
    // A file at a feature's root climbing one level is already outside its feature.
    files: ['src/features/*/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [{ ...CLIMBING_RELATIVE, group: ['../*'] }, OTHER_FEATURE_INTERNALS] },
      ],
    },
  },
  {
    files: ['src/shared/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [CLIMBING_RELATIVE, ANY_FEATURE] }],
    },
  },
  {
    files: ['src/shared/theme/**/*.ts'],
    rules: { 'no-restricted-syntax': 'off' },
  },
];
