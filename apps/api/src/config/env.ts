import { z } from 'zod';

/**
 * Which proxies may set X-Forwarded-For. "false" (default) trusts none, a number trusts that many
 * hops (e.g. 1 behind a single load balancer), anything else is a comma-separated IP/CIDR list.
 */
const TrustProxy = z
  .string()
  .default('false')
  .transform((value): boolean | number | string[] => {
    if (value === 'false') return false;
    if (/^\d+$/.test(value)) return Number(value);
    return value.split(',').map((entry) => entry.trim());
  });

/** The placeholder in .env.example; signing with it in production would be signing in public. */
const EXAMPLE_JWT_SECRET = 'dev-only-secret-change-me-0123456789abcdef';

const EnvSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
    DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
    CORS_ORIGINS: z
      .string()
      .optional()
      .transform((value) => (value ?? '*').split(',').map((origin) => origin.trim())),
    TRUST_PROXY: TrustProxy,
    /** HMAC key for session tokens. Generate with: openssl rand -base64 48 */
    JWT_SECRET: z.string().min(32, 'Use at least 32 characters'),
    /**
     * Free key from Google AI Studio. Without it, photo and voice logging are switched off.
     * Hosts can pass an unset secret as "", which means the same as no key.
     */
    GEMINI_API_KEY: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.string().min(20).optional(),
    ),
    GEMINI_MODEL: z.string().default('gemini-3.5-flash-lite'),
    AI_TIMEOUT_MS: z.coerce.number().int().min(1000).max(60_000).default(20_000),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV === 'production' && env.CORS_ORIGINS.includes('*')) {
      ctx.addIssue({
        code: 'custom',
        path: ['CORS_ORIGINS'],
        message: 'Set explicit origins in production; "*" is only for development',
      });
    }
    if (env.NODE_ENV === 'production' && env.JWT_SECRET === EXAMPLE_JWT_SECRET) {
      ctx.addIssue({
        code: 'custom',
        path: ['JWT_SECRET'],
        message: 'Generate a real secret; the example value is public',
      });
    }
  });

export type AppConfig = Readonly<z.infer<typeof EnvSchema>>;

/** Validates the environment once at boot. The API refuses to start with a bad config. */
export function loadConfig(env: NodeJS.ProcessEnv): AppConfig {
  const result = EnvSchema.safeParse(env);
  if (!result.success) {
    const problems = result.error.issues.map(
      (issue) => `  ${issue.path.join('.')}: ${issue.message}`,
    );
    throw new Error(`Invalid environment:\n${problems.join('\n')}`);
  }
  return Object.freeze(result.data);
}
