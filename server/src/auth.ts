/** No emails or passwords: a phone holds a secret token, and only its hash is stored here. */
import { createHash, randomBytes } from 'node:crypto';
import type { FastifyRequest } from 'fastify';
import type { Db, ObjectId } from 'mongodb';
import { ApiError } from './http.ts';
import { collection } from './models.ts';

export const newToken = () => randomBytes(24).toString('base64url');
export const hash = (token: string) => createHash('sha256').update(token).digest('hex');

export async function userOf(db: Db, request: FastifyRequest): Promise<ObjectId> {
  const token = /^Bearer (\S+)$/.exec(request.headers.authorization ?? '')?.[1];
  const session = token && (await collection(db, 'sessions').findOne({ tokenHash: hash(token) }));
  if (!session) throw new ApiError(401, 'signed_out', 'This phone is not signed in.');
  return session.userId;
}
