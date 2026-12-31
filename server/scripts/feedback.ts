/**
 * Read and answer feedback. Run it on your own computer, from server/:
 *   MONGODB_URI="..." npm run feedback                      list who is waiting for an answer
 *   MONGODB_URI="..." npm run feedback <id> "your reply"    answer one person
 */
import { connect } from '../src/db.ts';
import { reply, waiting } from '../src/inbox.ts';

const [id, text] = process.argv.slice(2);
if (!process.env.MONGODB_URI) throw new Error('Set MONGODB_URI first.');
const { client, db } = await connect(process.env.MONGODB_URI, 'momi');
try {
  if (id) { await reply(db, id, text); console.log('Sent.'); }
  else console.table(await waiting(db));
} finally {
  await client.close();
}
