import { Provider } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';

import * as schema from './schema';

export const DATABASE = Symbol('DATABASE');
export const PG_POOL = Symbol('PG_POOL');

export const poolProvider: Provider = {
  provide: PG_POOL,
  inject: [ConfigService],

  useFactory: (config: ConfigService) => {
    return new Pool({
      connectionString: config.getOrThrow<string>('DATABASE_URL'),
      max: 20,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
      application_name: 'llm-integration-service',
    });
  },
};

export const databaseProvider: Provider = {
  provide: DATABASE,
  inject: [PG_POOL],

  useFactory: (pool: Pool) => {
    return drizzle(pool, { schema });
  },
};