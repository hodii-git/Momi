/** Every setting, from environment variables: set them in Netlify, or in server/.env on a developer's machine. */
export type Env = { mongoUri: string; mongoDb: string; adminPassword?: string };

export function readEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const missing = ['MONGODB_URI'].filter((name) => !source[name]?.trim());
  if (missing.length) throw new Error(`Missing environment variable: ${missing.join(', ')}. See server/.env.example.`);
  return { mongoUri: source.MONGODB_URI!.trim(), mongoDb: source.MONGODB_DB?.trim() || 'momi', ...(source.ADMIN_PASSWORD?.trim() && { adminPassword: source.ADMIN_PASSWORD.trim() }) };
}
