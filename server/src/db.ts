/** The only place that talks to the MongoDB driver's connection. The app never gets these credentials. */
import { MongoClient, type Db, type IndexDescription } from 'mongodb';
import type { Collections } from './models.ts';

export async function connect(uri: string, name: string): Promise<{ client: MongoClient; db: Db }> {
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10_000 });
  await client.connect();
  return { client, db: client.db(name) };
}

export const ping = (db: Db): Promise<boolean> => db.command({ ping: 1 }).then(() => true, () => false);

const unique = (key: IndexDescription['key']): IndexDescription => ({ key, unique: true });
const expires: IndexDescription = { key: { expiresAt: 1 }, expireAfterSeconds: 0 };

export const INDEXES: Record<keyof Collections, IndexDescription[]> = {
  users: [],
  sessions: [unique({ tokenHash: 1 }), { key: { userId: 1 } }],
  links: [unique({ tokenHash: 1 }), { key: { fromUserId: 1 } }, { key: { toUserId: 1 } }, expires],
  days: [unique({ userId: 1, date: 1 })],
  devices: [unique({ pushToken: 1 }), { key: { userId: 1 } }],
  consents: [{ key: { userId: 1, at: -1 } }],
  boards: [unique({ scope: 1, place: 1, period: 1, metric: 1 })],
  challenges: [unique({ kind: 1, startsOn: 1, title: 1 })],
  entries: [unique({ challengeId: 1, userId: 1 }), { key: { userId: 1 } }],
  awards: [unique({ userId: 1, sourceId: 1, period: 1 })],
  reports: [{ key: { status: 1, createdAt: 1 } }],
  blocks: [unique({ userId: 1, blockedUserId: 1 })],
  messages: [{ key: { createdAt: -1 } }],
  feedback: [{ key: { userId: 1, createdAt: 1 } }],
  subscriptions: [unique({ userId: 1 })],
};

/** Safe to run at every start: MongoDB leaves an index that already exists alone. */
export async function ensureIndexes(db: Db) {
  for (const [name, indexes] of Object.entries(INDEXES)) if (indexes.length) await db.collection(name).createIndexes(indexes);
}
