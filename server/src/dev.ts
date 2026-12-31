/** Runs the same API on your own machine. In production Netlify runs it (netlify/functions/api.ts). */
import { serve } from '@hono/node-server';
import { mountAdmin } from './admin.ts';
import { buildApp } from './app.ts';
import { database } from './db.ts';
import { readEnv } from './env.ts';

const env = readEnv();
const app = buildApp(() => database(env.mongoUri, env.mongoDb));
mountAdmin(app, () => database(env.mongoUri, env.mongoDb), env.adminPassword);
const port = Number(process.env.PORT || 3000);
serve({ fetch: app.fetch, port }, () => console.log(`Momi API on http://localhost:${port}`));
