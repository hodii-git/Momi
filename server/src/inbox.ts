/** The owner's side of feedback (BUILD_PLAN.md P5-02). Run from scripts/feedback.ts; there is no route for it on purpose. */
import { ObjectId, type Db } from 'mongodb';
import { collection } from './models.ts';

/** People whose last message has not been answered, the longest wait first. */
export async function waiting(db: Db) {
  const all = await collection(db, 'feedback').find({}).sort({ createdAt: 1 }).toArray();
  const last = new Map(all.map((m) => [String(m.userId), m]));
  const open = [...last.values()].filter((m) => m.from === 'user').sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  return Promise.all(open.map(async (m) => ({ id: String(m.userId), name: (await collection(db, 'users').findOne({ _id: m.userId }))?.displayName ?? '(no name)', when: m.createdAt.toISOString().slice(0, 10), message: m.text })));
}

export async function reply(db: Db, userId: string, text: string) {
  const id = new ObjectId(userId);
  if (!text?.trim()) throw new Error('Write the reply in quotes after the id.');
  if (!(await collection(db, 'users').findOne({ _id: id }))) throw new Error('No such person.');
  await collection(db, 'feedback').insertOne({ userId: id, from: 'owner', text: text.trim().slice(0, 1000), createdAt: new Date() });
}
