/** Builds the leaderboards once a day, when the server is hosted. */
import type { Config } from '@netlify/functions';
import { database } from '../../src/db.ts';
import { readEnv } from '../../src/env.ts';
import { buildBoards } from '../../src/jobs/boards.ts';

export default async () => {
  const env = readEnv();
  await buildBoards(await database(env.mongoUri, env.mongoDb));
};

export const config: Config = { schedule: '@daily' };
