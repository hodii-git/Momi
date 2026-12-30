/** The challenges running today and the ones coming next (BUILD_PLAN.md P4-13). */
import type { App, GetDb } from '../app.ts';
import { userOf } from '../auth.ts';
import { openChallenges } from '../jobs/challenges.ts';
import { collection } from '../models.ts';

export function challengeRoutes(app: App, db: GetDb) {
  app.get('/challenges', async (c) => {
    const d = await db();
    await userOf(d, c);
    const now = new Date();
    // Opened here too, so the list is never empty where no daily job runs (direct mode)
    await openChallenges(d, now);
    const today = now.toISOString().slice(0, 10);
    const found = await collection(d, 'challenges').find({ endsOn: { $gte: today } }).sort({ startsOn: 1 }).toArray();
    const list = found.map(({ _id, closed, ...rest }) => ({ id: _id, ...rest }));
    return c.json({ current: list.filter((x) => x.startsOn <= today), next: list.filter((x) => x.startsOn > today) });
  });
}
