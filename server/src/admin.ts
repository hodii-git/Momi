/**
 * The owner's screen: a web page at /admin that shows what is happening and acts on it.
 *
 * It is mounted only by the real server (netlify/functions/api.ts and dev.ts), never by buildApp, so none of it
 * is inside the app. Without ADMIN_PASSWORD (16 characters or more) it does not exist at all.
 * Sign-in is rate limited, the pass lasts an hour, there are no cookies, and every action is logged.
 */
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import type { Context } from 'hono';
import { ObjectId, type Db } from 'mongodb';
import { z } from 'zod';
import type { App, GetDb } from './app.ts';
import { ADMIN_PAGE, PAGE_CSP } from './adminPage.ts';
import { ApiError, parse, readBody } from './http.ts';
import { reply, waiting } from './inbox.ts';
import { limit } from './limit.ts';
import { collection } from './models.ts';
import { decide } from './review.ts';
import { erase } from './routes/accounts.ts';

export const MIN_PASSWORD = 16;
const HOUR = 3_600_000;
const PAGE = 50;
const sha = (text: string) => createHash('sha256').update(text).digest();

type Action = { label: string; action: string; id: string; danger?: boolean; ask?: 'text' | 'confirm' };
type Row = { cells: Record<string, unknown>; actions?: Action[]; open?: string };
type Section = { title: string; rows: Row[]; actions?: Action[] };

const day = (at?: Date | null) => (at ? at.toISOString().slice(0, 16).replace('T', ' ') : '');
const hexId = z.string().regex(/^[a-f0-9]{24}$/);

async function names(d: Db, ids: (ObjectId | undefined)[]) {
  const users = await collection(d, 'users').find({ _id: { $in: ids.filter(Boolean) as ObjectId[] } }, { projection: { displayName: 1, name: 1 } }).toArray();
  const known = new Map(users.map((u) => [String(u._id), u.displayName || u.name || '(no name)']));
  return (id?: ObjectId) => (id ? known.get(String(id)) ?? '(deleted)' : '');
}

async function reportRows(d: Db, filter: object): Promise<Row[]> {
  const rows = await collection(d, 'reports').find(filter).sort({ createdAt: -1 }).limit(200).toArray();
  const who = await names(d, rows.flatMap((r) => [r.fromUserId, r.aboutUserId]));
  return rows.map((r) => ({
    cells: { when: day(r.createdAt), about: who(r.aboutUserId), from: who(r.fromUserId), reason: r.reason, message: r.text ?? '', status: r.status },
    open: String(r.aboutUserId),
    actions: r.status !== 'open' ? [] : [
      { label: 'Dismiss', action: 'dismiss', id: String(r._id) },
      ...(r.messageId ? [{ label: 'Delete message', action: 'deleteMessage', id: String(r.messageId), danger: true, ask: 'confirm' as const }] : []),
      { label: 'Remove person', action: 'remove', id: String(r.aboutUserId), danger: true, ask: 'confirm' },
    ],
  }));
}

async function messageRows(d: Db, filter: object): Promise<Row[]> {
  const rows = await collection(d, 'messages').find(filter).sort({ createdAt: -1 }).limit(200).toArray();
  const who = await names(d, rows.map((m) => m.userId));
  return rows.map((m) => ({
    cells: { when: day(m.createdAt), who: who(m.userId), message: m.text, hidden: m.hidden ? 'hidden' : '' },
    open: String(m.userId),
    actions: [
      { label: m.hidden ? 'Show' : 'Hide', action: m.hidden ? 'unhide' : 'hide', id: String(m._id) },
      { label: 'Delete', action: 'deleteMessage', id: String(m._id), danger: true, ask: 'confirm' },
    ],
  }));
}

async function blockRows(d: Db, filter: object): Promise<Row[]> {
  const rows = await collection(d, 'blocks').find(filter).sort({ createdAt: -1 }).limit(200).toArray();
  const who = await names(d, rows.flatMap((b) => [b.userId, b.blockedUserId]));
  return rows.map((b) => ({ cells: { when: day(b.createdAt), who: who(b.userId), blocked: who(b.blockedUserId) }, open: String(b.blockedUserId) }));
}

/** Never sessions' hashes, push tokens or the times of day someone used an app. */
async function person(d: Db, id: ObjectId): Promise<Section[]> {
  const user = await collection(d, 'users').findOne({ _id: id });
  if (!user) throw new ApiError(404, 'not_found', 'No such person.');
  const [consents, days, links, awards, entries, feedback] = await Promise.all([
    collection(d, 'consents').find({ userId: id }).sort({ at: -1 }).limit(50).toArray(),
    collection(d, 'days').find({ userId: id }, { projection: { sessions: 0 } }).sort({ date: -1 }).limit(60).toArray(),
    collection(d, 'links').find({ $or: [{ fromUserId: id }, { toUserId: id }] }).toArray(),
    collection(d, 'awards').find({ userId: id }).sort({ earnedAt: -1 }).toArray(),
    collection(d, 'entries').find({ userId: id }).toArray(),
    collection(d, 'feedback').find({ userId: id }).sort({ createdAt: 1 }).toArray(),
  ]);
  const who = await names(d, links.flatMap((l) => [l.fromUserId, l.toUserId]));
  const challenges = await collection(d, 'challenges').find({ _id: { $in: entries.map((e) => e.challengeId) } }).toArray();
  return [
    {
      title: user.displayName || user.name || '(no name)',
      actions: [
        user.removed ? { label: 'Let back in', action: 'restore', id: String(id) } : { label: 'Remove from community', action: 'remove', id: String(id), danger: true, ask: 'confirm' },
        { label: 'Delete account for good', action: 'erase', id: String(id), danger: true, ask: 'confirm' },
      ],
      rows: [{ cells: { id: String(id), name: user.name, displayName: user.displayName, role: user.role, joined: day(user.createdAt), country: user.country, region: user.region, gender: user.gender, timeZone: user.timeZone, trialStarted: day(user.trialStartedAt), removed: user.removed ? 'yes' : '' } }],
    },
    { title: 'Sign-up answers', rows: user.answers ? [{ cells: user.answers }] : [] },
    { title: 'Sharing choices', rows: consents.map((c) => ({ cells: { when: day(c.at), leaderboards: c.boards ? 'on' : 'off', wall: c.wall ? 'on' : 'off', wording: c.textVersion } })) },
    { title: 'Screen time (last 60 saved days, minutes)', rows: days.map((r) => ({ cells: { date: r.date, total: Object.values(r.apps).reduce((a, b) => a + b, 0), limit: r.off ? 'off' : r.limit, apps: Object.entries(r.apps).map(([a, m]) => `${r.names?.[a] ?? a} ${m}`).join(', ') } })) },
    { title: 'Links', rows: links.map((l) => ({ cells: { type: l.type, status: l.status, from: who(l.fromUserId), to: who(l.toUserId), since: day(l.createdAt) } })) },
    { title: 'Challenges joined', rows: challenges.map((c) => ({ cells: { title: c.title, from: c.startsOn, to: c.endsOn } })) },
    { title: 'Awards', rows: awards.map((a) => ({ cells: { title: a.title, period: a.period, rank: a.rank } })) },
    { title: 'Chat messages', rows: await messageRows(d, { userId: id }) },
    { title: 'Reports about them', rows: await reportRows(d, { aboutUserId: id }) },
    { title: 'Reports by them', rows: await reportRows(d, { fromUserId: id }) },
    { title: 'Blocks', rows: await blockRows(d, { $or: [{ userId: id }, { blockedUserId: id }] }) },
    { title: 'Feedback', actions: [{ label: 'Write to them', action: 'reply', id: String(id), ask: 'text' }], rows: feedback.map((m) => ({ cells: { when: day(m.createdAt), from: m.from, message: m.text } })) },
  ];
}

async function view(d: Db, name: string, q: string, page: number): Promise<Section[]> {
  if (name === 'person') return person(d, new ObjectId(parse(hexId, q)));
  if (name === 'reports') return [{ title: 'Open reports', rows: await reportRows(d, { status: 'open' }) }, { title: 'Closed', rows: await reportRows(d, { status: 'closed' }) }];
  if (name === 'chat') return [{ title: 'Community chat, newest first', rows: await messageRows(d, {}) }];
  if (name === 'blocks') return [{ title: 'Blocks', rows: await blockRows(d, {}) }];
  if (name === 'feedback') {
    const open = await waiting(d);
    const all = await collection(d, 'feedback').find({}).sort({ createdAt: -1 }).limit(200).toArray();
    const who = await names(d, all.map((m) => m.userId));
    return [
      { title: 'Waiting for an answer', rows: open.map((m) => ({ cells: { when: m.when, who: m.name, message: m.message }, open: m.id, actions: [{ label: 'Reply', action: 'reply', id: m.id, ask: 'text' }] })) },
      { title: 'Everything, newest first', rows: all.map((m) => ({ cells: { when: day(m.createdAt), who: who(m.userId), from: m.from, message: m.text }, open: String(m.userId) })) },
    ];
  }
  if (name === 'people') {
    const safe = q.slice(0, 40).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const filter = !q ? {} : /^[a-f0-9]{24}$/.test(q) ? { _id: new ObjectId(q) } : { $or: [{ displayName: { $regex: safe, $options: 'i' } }, { name: { $regex: safe, $options: 'i' } }] };
    const users = await collection(d, 'users').find(filter).sort({ createdAt: -1 }).skip(page * PAGE).limit(PAGE).toArray();
    return [{ title: `People (${await collection(d, 'users').countDocuments(filter)})`, rows: users.map((u) => ({ cells: { name: u.name, displayName: u.displayName, role: u.role, country: u.country, joined: day(u.createdAt), removed: u.removed ? 'removed' : '' }, open: String(u._id) })) }];
  }
  if (name === 'activity') {
    const [consents, links, awards, challenges, days] = await Promise.all([
      collection(d, 'consents').find({}).sort({ at: -1 }).limit(30).toArray(),
      collection(d, 'links').find({}).sort({ createdAt: -1 }).limit(30).toArray(),
      collection(d, 'awards').find({}).sort({ earnedAt: -1 }).limit(30).toArray(),
      collection(d, 'challenges').find({}).sort({ startsOn: -1 }).limit(30).toArray(),
      collection(d, 'days').find({}, { projection: { sessions: 0 } }).sort({ receivedAt: -1 }).limit(30).toArray(),
    ]);
    const who = await names(d, [...consents.map((c) => c.userId), ...links.flatMap((l) => [l.fromUserId, l.toUserId]), ...awards.map((a) => a.userId), ...days.map((r) => r.userId)]);
    return [
      { title: 'Latest uploads', rows: days.map((r) => ({ cells: { received: day(r.receivedAt), who: who(r.userId), date: r.date, minutes: Object.values(r.apps).reduce((a, b) => a + b, 0) }, open: String(r.userId) })) },
      { title: 'Sharing changes', rows: consents.map((c) => ({ cells: { when: day(c.at), who: who(c.userId), leaderboards: c.boards ? 'on' : 'off', wall: c.wall ? 'on' : 'off' }, open: String(c.userId) })) },
      { title: 'Invites and links', rows: links.map((l) => ({ cells: { when: day(l.createdAt), type: l.type, status: l.status, from: who(l.fromUserId), to: who(l.toUserId) }, open: String(l.fromUserId) })) },
      { title: 'Awards', rows: awards.map((a) => ({ cells: { when: day(a.earnedAt), who: who(a.userId), title: a.title, rank: a.rank }, open: String(a.userId) })) },
      { title: 'Challenges', rows: challenges.map((c) => ({ cells: { title: c.title, kind: c.kind, from: c.startsOn, to: c.endsOn } })) },
    ];
  }
  if (name === 'log') {
    const rows = await collection(d, 'audit').find({}).sort({ at: -1 }).limit(200).toArray();
    return [{ title: 'What was done here', rows: rows.map((r) => ({ cells: { when: day(r.at), action: r.action, target: r.target, from: r.ip } })) }];
  }
  if (name !== 'overview') throw new ApiError(404, 'not_found', 'No such page.');
  const since = (days: number) => new Date(Date.now() - days * 24 * HOUR);
  const count = (c: Parameters<typeof collection>[1], f: object = {}) => collection(d, c).countDocuments(f as never);
  const cells = {
    people: await count('users'), referees: await count('users', { role: 'referee' }), newThisWeek: await count('users', { createdAt: { $gte: since(7) } }),
    uploadedToday: await count('days', { receivedAt: { $gte: since(1) } }), removed: await count('users', { removed: true }),
    links: await count('links', { status: 'accepted' }), chatMessages: await count('messages'), hiddenMessages: await count('messages', { hidden: true }),
    openReports: await count('reports', { status: 'open' }), blocks: await count('blocks'), feedbackWaiting: (await waiting(d)).length,
    challenges: await count('challenges'), awards: await count('awards'), subscriptions: await count('subscriptions'),
  };
  return [{ title: 'Right now', rows: [{ cells }] }, { title: 'Open reports', rows: await reportRows(d, { status: 'open' }) }];
}

const Act = z.object({ action: z.enum(['remove', 'restore', 'erase', 'dismiss', 'hide', 'unhide', 'deleteMessage', 'reply']), id: hexId, text: z.string().max(1000).optional() }).strict();

async function act(d: Db, { action, id, text }: z.infer<typeof Act>) {
  const _id = new ObjectId(id);
  const found = (n: number) => { if (!n) throw new ApiError(404, 'not_found', 'It is already gone.'); };
  if (action === 'reply') {
    if (!text?.trim()) throw new ApiError(400, 'invalid_input', 'Write the reply first.');
    await reply(d, id, text);
  } else if (action === 'remove') await decide(d, id, 'remove');
  else if (action === 'restore') found((await collection(d, 'users').updateOne({ _id }, { $unset: { removed: '' } })).matchedCount);
  else if (action === 'erase') await erase(d, _id);
  else if (action === 'dismiss') found((await collection(d, 'reports').updateOne({ _id }, { $set: { status: 'closed' } })).matchedCount);
  else if (action === 'deleteMessage') {
    found((await collection(d, 'messages').deleteOne({ _id })).deletedCount);
    await collection(d, 'reports').updateMany({ messageId: _id }, { $set: { status: 'closed' } });
  } else found((await collection(d, 'messages').updateOne({ _id }, { $set: { hidden: action === 'hide' } })).matchedCount);
}

export function mountAdmin(app: App, db: GetDb, password: string | undefined) {
  if (!password || password.length < MIN_PASSWORD) return;
  const key = sha(`momi-admin:${password}`);
  const sign = (until: number) => createHmac('sha256', key).update(String(until)).digest('hex');
  const same = (a: string, b: string) => timingSafeEqual(sha(a), sha(b));
  const guard = (c: Context) => {
    const [until, mac] = (c.req.header('authorization') ?? '').replace(/^Bearer /, '').split('.');
    if (!mac || !(Number(until) > Date.now()) || !same(mac, sign(Number(until)))) throw new ApiError(401, 'signed_out', 'Sign in again.');
  };
  const safe = (c: Context) => {
    c.header('Cache-Control', 'no-store');
    c.header('X-Content-Type-Options', 'nosniff');
    c.header('X-Frame-Options', 'DENY');
    c.header('Referrer-Policy', 'no-referrer');
    c.header('Strict-Transport-Security', 'max-age=31536000');
  };

  app.get('/admin', (c) => { safe(c); c.header('Content-Security-Policy', PAGE_CSP); return c.html(ADMIN_PAGE); });
  app.post('/admin/login', async (c) => {
    safe(c);
    await limit(db, c, 'admin-login', 5, HOUR / 4);
    const { password: tried } = parse(z.object({ password: z.string().max(200) }), await readBody(c));
    if (!same(tried, password)) throw new ApiError(401, 'wrong_password', 'That is not the password.');
    const until = Date.now() + HOUR;
    return c.json({ token: `${until}.${sign(until)}` });
  });
  app.get('/admin/api/:view', async (c) => {
    safe(c); guard(c);
    const page = parse(z.coerce.number().int().min(0).max(10_000), c.req.query('page') ?? 0);
    return c.json({ sections: await view(await db(), c.req.param('view'), c.req.query('q') ?? '', page) });
  });
  app.post('/admin/act', async (c) => {
    safe(c); guard(c);
    const body = parse(Act, await readBody(c));
    const d = await db();
    await act(d, body);
    await collection(d, 'audit').insertOne({ action: body.action, target: body.id, ip: c.env?.ip ?? '', at: new Date() });
    return c.json({ done: true });
  });
}
