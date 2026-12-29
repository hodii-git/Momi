import { buildApp } from './app.ts';
import { connect, ensureIndexes } from './db.ts';
import { readEnv } from './env.ts';

async function main() {
  const env = readEnv();
  const { client, db } = await connect(env.mongoUri, env.mongoDb);
  await ensureIndexes(db);
  const app = buildApp({ db, logger: true });
  for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => app.close().then(() => client.close()).then(() => process.exit(0)));
  await app.listen({ port: env.port, host: '0.0.0.0' });
}

main().catch((error: Error) => { console.error(error.message); process.exit(1); });
