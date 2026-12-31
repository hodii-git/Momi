/** The owner's side of reports (BUILD_PLAN.md P4-29). Run from scripts/reports.ts; there is no route for it on purpose. */
import { ObjectId, type Db } from 'mongodb';
import { removeFromBoards } from './jobs/boards.ts';
import { collection } from './models.ts';

export async function openReports(db: Db) {
  const rows = await collection(db, 'reports').find({ status: 'open' }).sort({ createdAt: 1 }).toArray();
  const name = async (id: ObjectId) => (await collection(db, 'users').findOne({ _id: id }))?.displayName ?? '(no name)';
  return Promise.all(rows.map(async (r) => ({ about: String(r.aboutUserId), name: await name(r.aboutUserId), reason: r.reason, from: await name(r.fromUserId), when: r.createdAt.toISOString().slice(0, 10) })));
}

/** 'remove' takes the person off the wall, rankings and challenges; 'dismiss' leaves them. Both close their reports. */
export async function decide(db: Db, userId: string, what: 'remove' | 'dismiss') {
  const id = new ObjectId(userId);
  if (!(await collection(db, 'users').findOne({ _id: id }))) throw new Error('No such person.');
  if (what === 'remove') {
    await collection(db, 'users').updateOne({ _id: id }, { $set: { removed: true } });
    await removeFromBoards(db, id);
    await collection(db, 'entries').deleteMany({ userId: id });
  }
  await collection(db, 'reports').updateMany({ aboutUserId: id, status: 'open' }, { $set: { status: 'closed' } });
}
