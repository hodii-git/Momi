/**
 * Stands in for the `mongodb` package inside the app: the same calls server/src makes, sent as
 * database commands through the native driver. TEMPORARY, see the warning in CLAUDE.md.
 */
import Usage from '../../modules/momi-usage';
import { randomHex } from './random';

export class ObjectId {
  private hex: string;
  constructor(id?: string | ObjectId) {
    this.hex = id ? String(id) : Math.floor(Date.now() / 1000).toString(16).padStart(8, '0') + randomHex(8);
  }
  equals(other: unknown) { return String(other) === this.hex; }
  toString() { return this.hex; }
  toHexString() { return this.hex; }
  toJSON() { return this.hex; }
}
/** Only there so server/src/db.ts can be loaded; the app never calls its connect(). */
export class MongoClient {}

const encode = (v: any): any => {
  if (v instanceof ObjectId) return { $oid: v.toString() };
  if (v instanceof Date) return { $date: v.toISOString() };
  if (Array.isArray(v)) return v.map(encode);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined).map(([k, x]) => [k, encode(x)]));
  return v;
};
const decode = (_: string, v: any) => (v?.$oid ? new ObjectId(v.$oid) : v?.$date ? new Date(v.$date) : v);

export function directDb(uri: string, name: string) {
  const command = async (c: object) => {
    const reply = JSON.parse(await Usage.mongo(uri, name, JSON.stringify(encode(c))), decode);
    if (reply.writeErrors?.length) throw new Error(reply.writeErrors[0].errmsg);
    return reply;
  };
  const collection = (c: string) => {
    const find = (filter: object, o: { projection?: object } = {}) => {
      let sort: object | undefined;
      let limit = 0;
      const cursor = {
        sort: (s: object) => { sort = s; return cursor; },
        limit: (n: number) => { limit = n; return cursor; },
        toArray: async () => (await command({ find: c, filter, sort, projection: o.projection, ...(limit ? { limit } : {}), batchSize: limit || 5000, singleBatch: true })).cursor.firstBatch,
      };
      return cursor;
    };
    const update = async (q: object, u: object, upsert = false) => {
      const r = await command({ update: c, updates: [{ q, u, upsert }] });
      return { modifiedCount: r.nModified ?? 0, matchedCount: r.n ?? 0, upsertedCount: r.upserted?.length ?? 0 };
    };
    const remove = async (q: object, limit: number) => ({ deletedCount: (await command({ delete: c, deletes: [{ q, limit }] })).n ?? 0 });
    return {
      find,
      findOne: async (filter: object, o?: { projection?: object }) => (await find(filter, o).limit(1).toArray())[0] ?? null,
      insertOne: (doc: object) => command({ insert: c, documents: [doc] }),
      updateOne: (q: object, u: object, o?: { upsert?: boolean }) => update(q, u, o?.upsert),
      deleteOne: (q: object) => remove(q, 1),
      deleteMany: (q: object) => remove(q, 0),
      countDocuments: async (query: object) => (await command({ count: c, query })).n,
      findOneAndUpdate: async (query: object, u: object, o: { upsert?: boolean; returnDocument?: 'after' | 'before' } = {}) =>
        (await command({ findAndModify: c, query, update: u, upsert: !!o.upsert, new: o.returnDocument === 'after' })).value,
      bulkWrite: async (ops: any[]) => { for (const { replaceOne: r } of ops) await update(r.filter, r.replacement, r.upsert); },
      createIndexes: (list: { key: Record<string, number> }[]) =>
        command({ createIndexes: c, indexes: list.map((i) => ({ ...i, name: Object.entries(i.key).map(([k, v]) => `${k}_${v}`).join('_') })) }),
    };
  };
  return { collection, command };
}
