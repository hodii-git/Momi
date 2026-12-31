/** The store rating shown in the app (BUILD_PLAN.md P5-04). Google gives apps no feed of it, so the owner copies the
 *  real number from Play Console into the database. Nothing there, nothing shown. */
import type { App, GetDb } from '../app.ts';
import { collection } from '../models.ts';

export function ratingRoutes(app: App, db: GetDb) {
  app.get('/rating', async (c) => {
    const row = await collection(await db(), 'settings').findOne({ _id: 'storeRating' });
    const average = Number(row?.average), count = Number(row?.count);
    const real = average >= 1 && average <= 5 && Number.isInteger(count) && count > 0;
    return c.json(real ? { average, count } : null);
  });
}
