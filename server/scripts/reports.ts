/**
 * See and act on reports. Run it on your own computer, from server/:
 *   MONGODB_URI="..." npm run reports                 list the open reports
 *   MONGODB_URI="..." npm run reports remove <id>     take that person off the wall, rankings and challenges
 *   MONGODB_URI="..." npm run reports dismiss <id>    close their reports and leave them
 */
import { connect } from '../src/db.ts';
import { decide, openReports } from '../src/review.ts';

const [what, id] = process.argv.slice(2);
if (!process.env.MONGODB_URI) throw new Error('Set MONGODB_URI first.');
const { client, db } = await connect(process.env.MONGODB_URI, 'momi');
try {
  if (what === 'remove' || what === 'dismiss') { await decide(db, id, what); console.log(`Done: ${what} ${id}`); }
  else console.table(await openReports(db));
} finally {
  await client.close();
}
