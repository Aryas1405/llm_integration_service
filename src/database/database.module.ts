import {
  Global,
  Module,
  OnApplicationShutdown,
  Inject,
} from '@nestjs/common';

import { Pool } from 'pg';

import {
  databaseProvider,
  poolProvider,
  PG_POOL,
} from './database.provider';


@Global()
@Module({
  providers: [poolProvider, databaseProvider],
  exports: [databaseProvider],
})
export class DatabaseModule implements OnApplicationShutdown {
  constructor(
    @Inject(PG_POOL)
    private readonly pool: Pool,
  ) {}

  async onApplicationShutdown() {
    await this.pool.end();
  }
}