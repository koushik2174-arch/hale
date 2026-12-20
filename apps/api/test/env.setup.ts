import { inject } from 'vitest';

process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL = 'fatal';
process.env.DATABASE_URL = inject('databaseUrl');
