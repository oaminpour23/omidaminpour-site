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
const WHO = { name: 'Jane Doe', company: 'Baseten' };

describe('session tokens', () => {
  it('exports cookie constants', () => {
    expect(SESSION_COOKIE).toBe('oa_session');
    expect(SESSION_MAX_AGE_S).toBe(2592000);
  });

  it('round-trips identity and expiry', async () => {
    const t = await createSessionToken(SECRET, WHO, NOW);
    expect(t).toMatch(/^[A-Za-z0-9_-]+\.[0-9a-f]{64}$/);
    expect(await verifySessionToken(t, SECRET, NOW + 1000)).toEqual({
      exp: NOW + SESSION_MAX_AGE_S * 1000,
      name: 'Jane Doe',
      company: 'Baseten',
    });
  });

  it('round-trips non-ASCII names', async () => {
    const t = await createSessionToken(SECRET, { name: 'José Ñúñez', company: 'Société 日本' }, NOW);
    expect((await verifySessionToken(t, SECRET, NOW))?.name).toBe('José Ñúñez');
  });

  it('rejects a tampered HMAC', async () => {
    const t = await createSessionToken(SECRET, WHO, NOW);
    const last = t.at(-1) === '0' ? '1' : '0';
    expect(await verifySessionToken(t.slice(0, -1) + last, SECRET, NOW)).toBeNull();
  });

  it('rejects a tampered payload', async () => {
    const t = await createSessionToken(SECRET, WHO, NOW);
    const [, mac] = t.split('.');
    const forged = Buffer.from(JSON.stringify({ exp: NOW + 1e9, n: 'Admin', c: 'X' })).toString('base64url');
    expect(await verifySessionToken(`${forged}.${mac}`, SECRET, NOW)).toBeNull();
  });

  it('rejects a token signed with a different secret', async () => {
    const t = await createSessionToken('b'.repeat(64), WHO, NOW);
    expect(await verifySessionToken(t, SECRET, NOW)).toBeNull();
  });

  it('rejects an expired token', async () => {
    const t = await createSessionToken(SECRET, WHO, NOW);
    expect(await verifySessionToken(t, SECRET, NOW + SESSION_MAX_AGE_S * 1000 + 1)).toBeNull();
  });

  it('rejects missing or malformed tokens', async () => {
    const notJson = `${Buffer.from('nope').toString('base64url')}.${'0'.repeat(64)}`;
    for (const bad of [undefined, '', 'garbage', '123.', '.abc', 'x.y.z', notJson]) {
      expect(await verifySessionToken(bad, SECRET, NOW)).toBeNull();
    }
  });

  it('rejects everything when the secret is empty', async () => {
    const t = await createSessionToken(SECRET, WHO, NOW);
    expect(await verifySessionToken(t, '', NOW)).toBeNull();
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
  it('accepts any password in a comma-separated list', () => {
    expect(checkPassword('hunter2', 'hunter2,dashboard2026')).toBe(true);
    expect(checkPassword('dashboard2026', 'hunter2,dashboard2026')).toBe(true);
    expect(checkPassword('other', 'hunter2,dashboard2026')).toBe(false);
  });
  it('ignores spaces around the commas, keeps spaces inside a password', () => {
    expect(checkPassword('dashboard2026', ' hunter2 , dashboard2026 ')).toBe(true);
    expect(checkPassword('open sesame', 'hunter2, open sesame')).toBe(true);
  });
  it('never treats an empty entry as a password', () => {
    expect(checkPassword('', 'hunter2,,dashboard2026,')).toBe(false);
    expect(checkPassword(' ', ' , ')).toBe(false);
  });
  it('does not match part of the list', () => {
    expect(checkPassword('hunter2,dashboard2026', 'hunter2,dashboard2026')).toBe(false);
    expect(checkPassword('hunter', 'hunter2,dashboard2026')).toBe(false);
  });
});
