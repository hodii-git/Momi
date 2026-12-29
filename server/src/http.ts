/** One way to check input and one shape for errors: { error: { code, message } }. */
import type { FastifyError, FastifyInstance } from 'fastify';
import { z } from 'zod';

export class ApiError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) { super(message); }
}

/** Use in every route: const body = parse(Schema, request.body). */
export function parse<S extends z.ZodType>(schema: S, input: unknown): z.infer<S> {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  const message = result.error.issues.map((i) => `${i.path.join('.') || 'body'}: ${i.message}`).join('; ');
  throw new ApiError(400, 'invalid_input', message);
}

export function handleErrors(app: FastifyInstance) {
  app.setErrorHandler((error: FastifyError | ApiError, request, reply) => {
    if (error instanceof ApiError) return reply.status(error.status).send({ error: { code: error.code, message: error.message } });
    const status = error.statusCode ?? 500;
    // Fastify's own complaints (bad JSON, body too large) are safe to repeat; anything else is not
    if (status < 500) return reply.status(status).send({ error: { code: 'bad_request', message: error.message } });
    request.log.error(error);
    return reply.status(500).send({ error: { code: 'server_error', message: 'Something went wrong. Please try again.' } });
  });
  app.setNotFoundHandler((_request, reply) => reply.status(404).send({ error: { code: 'not_found', message: 'No such address.' } }));
}
