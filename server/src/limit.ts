/** A small in-memory limit per address. One server is enough for now; several would need a shared store. */
import type { FastifyRequest } from 'fastify';
import { ApiError } from './http.ts';

export function limiter(max: number, windowMs: number) {
  const hits = new Map<string, { count: number; until: number }>();
  return async (request: FastifyRequest) => {
    const now = Date.now();
    if (hits.size > 10_000) for (const [key, hit] of hits) if (hit.until < now) hits.delete(key);
    const hit = hits.get(request.ip);
    if (!hit || hit.until < now) return void hits.set(request.ip, { count: 1, until: now + windowMs });
    if (++hit.count > max) throw new ApiError(429, 'too_many', 'Too many tries. Please wait a while.');
  };
}
