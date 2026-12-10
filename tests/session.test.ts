import { describe, it, expect } from 'vitest';
import {
  createSessionToken,
  verifySessionToken,
  checkPassword,
  SESSION_COOKIE,
  SESSION_MAX_AGE_S,
} from '../src/lib/session';

const SECRET = 'a'.repeat(64);
const NOW = 1_800_000_000_000;

describe('session tokens', () => {
  it('exports cookie constants', () => {
    expect(SESSION_COOKIE).toBe('oa_session');
    expect(SESSION_MAX_AGE_S).toBe(2592000);
  });

  it('verifies a fresh token', async () => {
    const t = await createSessionToken(SECRET, NOW);
    expect(t).toMatch(/^\d+\.[0-9a-f]{64}$/);
    expect(await verifySessionToken(t, SECRET, NOW + 1000)).toBe(true);
  });

  it('rejects a tampered HMAC', async () => {
    const t = await createSessionToken(SECRET, NOW);
    const last = t.at(-1) === '0' ? '1' : '0';
    expect(await verifySessionToken(t.slice(0, -1) + last, SECRET, NOW)).toBe(false);
  });

  it('rejects a tampered expiry', async () => {
    const t = await createSessionToken(SECRET, NOW);
    const [exp, mac] = t.split('.');
    expect(await verifySessionToken(`${Number(exp) + 1}.${mac}`, SECRET, NOW)).toBe(false);
  });

  it('rejects a token signed with a different secret', async () => {
    const t = await createSessionToken('b'.repeat(64), NOW);
    expect(await verifySessionToken(t, SECRET, NOW)).toBe(false);
  });

  it('rejects an expired token', async () => {
    const t = await createSessionToken(SECRET, NOW);
    const exp = Number(t.split('.')[0]);
    expect(exp).toBe(NOW + SESSION_MAX_AGE_S * 1000);
    expect(await verifySessionToken(t, SECRET, exp + 1)).toBe(false);
  });

  it('rejects missing or malformed tokens', async () => {
    for (const bad of [undefined, '', 'garbage', '123.', '.abc', 'x.y.z']) {
      expect(await verifySessionToken(bad, SECRET, NOW)).toBe(false);
    }
  });

  it('rejects everything when the secret is empty', async () => {
    const t = await createSessionToken(SECRET, NOW);
    expect(await verifySessionToken(t, '', NOW)).toBe(false);
  });
});

describe('checkPassword', () => {
  it('trims surrounding whitespace from input', () => {
    expect(checkPassword('hunter2 \n', 'hunter2')).toBe(true);
  });
  it('is case-sensitive', () => {
    expect(checkPassword('Hunter2', 'hunter2')).toBe(false);
  });
  it('rejects empty input and different lengths', () => {
    expect(checkPassword('', 'hunter2')).toBe(false);
    expect(checkPassword('hunter', 'hunter2')).toBe(false);
  });
  it('rejects when no password is configured', () => {
    expect(checkPassword('', '')).toBe(false);
  });
});
