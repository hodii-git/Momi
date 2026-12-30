/**
 * TEMPORARY direct mode (owner decision, see CLAUDE.md): the server's own routes run inside the app and
 * talk to MongoDB themselves. Switched on by building with EXPO_PUBLIC_MONGODB_URI.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { directDb } from './mongodb';
import { randomHex } from './random';

export const MONGO = (process.env.EXPO_PUBLIC_MONGODB_URI || '').trim();

let app: Promise<{ request: (path: string, init: object, env: object) => Promise<Response> }> | undefined;
let phone = '';

async function start() {
  // require, so the app's type check does not follow into the server's own packages
  const { buildApp } = require('../../server/src/app');
  const { ensureIndexes } = require('../../server/src/db');
  const db = directDb(MONGO, 'momi');
  await ensureIndexes(db);
  // The server limits attempts per caller, so each install needs its own name
  phone = (await AsyncStorage.getItem('momi.phone')) || randomHex(8);
  await AsyncStorage.setItem('momi.phone', phone);
  return buildApp(async () => db);
}

/** No server runs the daily job in direct mode, so the phone does it: challenges, then missing boards, then awards. */
export async function directBoards() {
  const { openChallenges } = require('../../server/src/jobs/challenges');
  const { buildBoards } = require('../../server/src/jobs/boards');
  const { awardClosed } = require('../../server/src/jobs/awards');
  const db = directDb(MONGO, 'momi');
  await openChallenges(db);
  await buildBoards(db);
  await awardClosed(db);
}

export async function directFetch(path: string, init: object): Promise<Response> {
  app ??= start().catch((e) => { app = undefined; throw e; });
  return (await app).request(`http://momi.local${path}`, init, { ip: phone });
}
