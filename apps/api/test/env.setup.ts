import { inject } from 'vitest';

process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL = 'fatal';
process.env.JWT_SECRET = 'test-secret-0123456789abcdef0123456789';
process.env.DATABASE_URL = inject('databaseUrl');
