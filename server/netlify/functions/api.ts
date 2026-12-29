/** The whole API as one Netlify function. Nothing runs between requests: no server to look after. */
import type { Config, Context } from '@netlify/functions';
import { buildApp } from '../../src/app.ts';
import { database } from '../../src/db.ts';
import { readEnv } from '../../src/env.ts';

const app = buildApp(() => { const env = readEnv(); return database(env.mongoUri, env.mongoDb); });

export default (request: Request, context: Context) => app.fetch(request, { ip: context.ip });

export const config: Config = { path: '/*' };
