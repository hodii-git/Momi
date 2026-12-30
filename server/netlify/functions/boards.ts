/** Builds the leaderboards once a day, when the server is hosted. */
import type { Config } from '@netlify/functions';
import { database } from '../../src/db.ts';
import { readEnv } from '../../src/env.ts';
import { buildBoards } from '../../src/jobs/boards.ts';
import { openChallenges } from '../../src/jobs/challenges.ts';

export default async () => {
  const env = readEnv();
  const db = await database(env.mongoUri, env.mongoDb);
  await openChallenges(db);
  await buildBoards(db);
};

export const config: Config = { schedule: '@daily' };
