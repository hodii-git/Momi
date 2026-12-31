/** The API itself. It knows nothing about where it runs, so tests call it directly. */
import { Hono } from 'hono';
import type { Db } from 'mongodb';
import { ping } from './db.ts';
import { handleErrors } from './http.ts';
import { accountRoutes } from './routes/accounts.ts';
import { awardRoutes } from './routes/awards.ts';
import { boardRoutes } from './routes/boards.ts';
import { moderationRoutes } from './routes/moderation.ts';
import { chatRoutes } from './routes/chat.ts';
import { challengeRoutes, entryRoutes } from './routes/challenges.ts';
import { consentRoutes } from './routes/consent.ts';
import { feedbackRoutes } from './routes/feedback.ts';
import { linkRoutes } from './routes/links.ts';
import { peopleRoutes } from './routes/people.ts';
import { ratingRoutes } from './routes/rating.ts';
import { statsRoutes } from './routes/stats.ts';
import { wallRoutes } from './routes/wall.ts';

export type App = Hono<{ Bindings: { ip?: string } }>;
export type GetDb = () => Promise<Db>;

export function buildApp(db: GetDb) {
  const app: App = new Hono();
  handleErrors(app);
  app.get('/health', async (c) => {
    const up = await db().then(ping, () => false);
    return c.json({ ok: up, database: up ? 'up' : 'down' }, up ? 200 : 503);
  });
  accountRoutes(app, db);
  consentRoutes(app, db);
  linkRoutes(app, db);
  statsRoutes(app, db);
  peopleRoutes(app, db);
  boardRoutes(app, db);
  moderationRoutes(app, db);
  challengeRoutes(app, db);
  entryRoutes(app, db);
  awardRoutes(app, db);
  wallRoutes(app, db);
  ratingRoutes(app, db);
  feedbackRoutes(app, db);
  chatRoutes(app, db);
  return app;
}
