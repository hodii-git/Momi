import Fastify from 'fastify';
import type { Db } from 'mongodb';
import { ping } from './db.ts';
import { handleErrors } from './http.ts';
import { accountRoutes } from './routes/accounts.ts';
import { linkRoutes } from './routes/links.ts';

/** Builds the server without opening a port, so tests can call it directly. */
export function buildApp({ db, logger = false }: { db?: Db; logger?: boolean } = {}) {
  // One proxy sits in front of the server when hosted; this gives the caller's real address and https
  const app = Fastify({ logger, trustProxy: (_address: string, hop: number) => hop < 1 });
  handleErrors(app);
  app.get('/health', async (_request, reply) => {
    const up = db ? await ping(db) : false;
    return reply.status(up ? 200 : 503).send({ ok: up, database: up ? 'up' : 'down' });
  });
  if (db) {
    accountRoutes(app, db);
    linkRoutes(app, db);
  }
  return app;
}
