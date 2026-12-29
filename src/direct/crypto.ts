/** Stands in for node:crypto inside the app: only what server/src/auth.ts uses. */
import { sha256 } from 'js-sha256';
import { randomHex } from './random';

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const base64url = (hex: string) => {
  const b = hex.match(/../g)!.map((x) => parseInt(x, 16));
  let out = '';
  for (let i = 0; i < b.length; i += 3) {
    const n = (b[i] << 16) | ((b[i + 1] ?? 0) << 8) | (b[i + 2] ?? 0);
    const chars = Math.min(4, Math.ceil(((b.length - i) * 4) / 3));
    for (let k = 0; k < chars; k++) out += ABC[(n >> (18 - 6 * k)) & 63];
  }
  return out;
};

export const randomBytes = (n: number) => { const hex = randomHex(n); return { toString: () => base64url(hex) }; };
export const createHash = (_: 'sha256') => ({ update: (text: string) => ({ digest: (_hex: 'hex') => sha256(text) }) });
