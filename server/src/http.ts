/** One way to check input and one shape for errors: { error: { code, message } }. */
import type { Context, Hono } from 'hono';
import { z } from 'zod';

export class ApiError extends Error {
  constructor(readonly status: 400 | 401 | 403 | 404 | 409 | 429, readonly code: string, message: string) { super(message); }
}

/** Use in every route: const body = parse(Schema, await readBody(c)). */
export function parse<S extends z.ZodType>(schema: S, input: unknown): z.infer<S> {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  const message = result.error.issues.map((i) => `${i.path.join('.') || 'body'}: ${i.message}`).join('; ');
  throw new ApiError(400, 'invalid_input', message);
}

export async function readBody(c: Context): Promise<unknown> {
  const text = await c.req.text();
  if (text.length > 100_000) throw new ApiError(400, 'bad_request', 'That is too much to send.');
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    throw new ApiError(400, 'bad_request', 'The request is not valid JSON.');
  }
}

export function handleErrors(app: Hono<any>) {
  app.onError((error, c) => {
    if (error instanceof ApiError) return c.json({ error: { code: error.code, message: error.message } }, error.status);
    // Anything unexpected stays in the logs; the caller learns nothing about it
    console.error(error);
    return c.json({ error: { code: 'server_error', message: 'Something went wrong. Please try again.' } }, 500);
  });
  app.notFound((c) => c.json({ error: { code: 'not_found', message: 'No such address.' } }, 404));
}
