/** Every setting the server reads, from environment variables (or server/.env on a developer's machine). */
export type Env = { port: number; mongoUri: string; mongoDb: string };

export function readEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const missing = ['MONGODB_URI'].filter((name) => !source[name]?.trim());
  if (missing.length) throw new Error(`Missing environment variable: ${missing.join(', ')}. See server/.env.example.`);
  const port = Number(source.PORT || 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be a number between 1 and 65535.');
  return { port, mongoUri: source.MONGODB_URI!.trim(), mongoDb: source.MONGODB_DB?.trim() || 'momi' };
}
