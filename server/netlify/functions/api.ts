/** The whole API as one Netlify function. Nothing runs between requests: no server to look after. */
import type { Config, Context } from '@netlify/functions';
import { mountAdmin } from '../../src/admin.ts';
import { buildApp } from '../../src/app.ts';
import { database } from '../../src/db.ts';
import { readEnv } from '../../src/env.ts';

const db = () => { const env = readEnv(); return database(env.mongoUri, env.mongoDb); };
const app = buildApp(db);
mountAdmin(app, db, process.env.ADMIN_PASSWORD?.trim());

export default (request: Request, context: Context) => app.fetch(request, { ip: context.ip });

export const config: Config = { path: '/*' };
