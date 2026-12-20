// API lint: the shared rules plus the clean-architecture boundaries from docs/RULES.md.
// Feature code lives in src/modules/<name>/{domain,application,infrastructure,interface}.
import { base } from '../../eslint.config.mjs';

const DRIVERS = ['@prisma/*', 'pg', 'fastify', '**/generated/**', '**/infrastructure/**'];

/** A relative import that climbs out of this module into another module's layer. */
const OTHER_MODULE_INTERNALS = {
  regex: String.raw`^(\.\./){2,}(?!shared/)[\w-]+/(domain|application|infrastructure|interface)/`,
  message: 'Import another module through its index.ts, never its internals.',
};

/** An import path that names another module's layer folder (from anywhere outside modules). */
const MODULE_INTERNALS_BY_PATH = {
  regex: String.raw`(^|/)modules/[\w-]+/(domain|application|infrastructure|interface)(/|$)`,
  message: 'Import a module through its index.ts, never its internals.',
};

export default [
  ...base,
  { ignores: ['src/generated/**', 'dist/**'] },
  {
    // Files outside layer folders (app.module, health, module roots). Layer folders below
    // replace this rule with their stricter set.
    files: ['src/**/*.ts'],
    rules: { 'no-restricted-imports': ['error', { patterns: [MODULE_INTERNALS_BY_PATH] }] },
  },
  {
    rules: {
      // Nest modules are decorated empty classes by design.
      '@typescript-eslint/no-extraneous-class': ['error', { allowWithDecorator: true }],
      // Nest types many option bags as classes (e.g. NestApplicationContextOptions); plain
      // object literals are the documented way to pass them.
      '@typescript-eslint/no-unsafe-class-instance-assignment': 'off',
    },
  },
  {
    files: ['src/**/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['@nestjs/*', ...DRIVERS], message: 'Domain code stays framework-free.' },
            {
              group: ['**/application/**', '**/interface/**'],
              message: 'Domain is the innermost layer.',
            },
            OTHER_MODULE_INTERNALS,
            MODULE_INTERNALS_BY_PATH,
          ],
        },
      ],
    },
  },
  {
    files: ['src/**/application/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: DRIVERS, message: 'Use cases depend on ports, not drivers.' },
            { group: ['**/interface/**'], message: 'Application must not depend on HTTP.' },
            OTHER_MODULE_INTERNALS,
            MODULE_INTERNALS_BY_PATH,
          ],
        },
      ],
    },
  },
  {
    files: ['src/**/infrastructure/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['**/interface/**'], message: 'Adapters must not depend on HTTP.' },
            OTHER_MODULE_INTERNALS,
            MODULE_INTERNALS_BY_PATH,
          ],
        },
      ],
    },
  },
  {
    files: ['src/**/interface/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@prisma/*', 'pg', '**/generated/**'],
              message: 'Controllers call use cases.',
            },
            OTHER_MODULE_INTERNALS,
            MODULE_INTERNALS_BY_PATH,
          ],
        },
      ],
    },
  },
];
