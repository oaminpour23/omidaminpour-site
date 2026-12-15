import { describe, it, expect, vi } from 'vitest';
import { handleLogin, parseIdentity } from '../src/lib/login';
import { verifySessionToken } from '../src/lib/session';
import type { VisitEvent } from '../src/lib/visitLog';

const env = { SITE_PASSWORD: 'open sesame', SESSION_SECRET: 's'.repeat(64) };

function post(fields: Record<string, string>, next?: string, host = 'omidaminpour.com') {
  const body = new URLSearchParams(fields);
  const q = next === undefined ? '' : `?next=${encodeURIComponent(next)}`;
  return new Request(`https://${host}/api/login${q}`, {
    method: 'POST',
    body,
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
  });
}
const good = { password: 'open sesame\n', name: ' Jane Doe ', company: 'Baseten ' };

describe('parseIdentity', () => {
  const fd = (o: Record<string, string>) => {
    const f = new FormData();
    for (const [k, v] of Object.entries(o)) f.set(k, v);
    return f;
  };
  it('trims both fields', () => {
    expect(parseIdentity(fd({ name: ' Jane ', company: ' Acme ' }))).toEqual({ name: 'Jane', company: 'Acme' });
  });
  it('requires both fields', () => {
    expect(parseIdentity(fd({ name: 'Jane', company: '   ' }))).toBeNull();
    expect(parseIdentity(fd({ company: 'Acme' }))).toBeNull();
  });
  it('caps each field at 80 characters', () => {
    const r = parseIdentity(fd({ name: 'x'.repeat(200), company: 'y'.repeat(81) }))!;
    expect(r.name).toHaveLength(80);
    expect(r.company).toHaveLength(80);
  });
});

describe('handleLogin', () => {
  it('right password + identity → 303 to next, session carries identity, logs one login event', async () => {
    const log = vi.fn(async (_e: VisitEvent) => {});
    const res = await handleLogin(post(good, '/work/maxine'), env, log);
    expect(res.status).toBe(303);
    expect(res.headers.get('location')).toBe('/work/maxine');
    const cookie = res.headers.get('set-cookie')!;
    expect(cookie).toContain('HttpOnly');
    const token = /oa_session=([^;]+)/.exec(cookie)![1];
    const s = await verifySessionToken(token, env.SESSION_SECRET);
    expect(s).toMatchObject({ name: 'Jane Doe', company: 'Baseten' });
    expect(log).toHaveBeenCalledTimes(1);
    expect(log.mock.calls[0][0]).toMatchObject({ event: 'login', name: 'Jane Doe', company: 'Baseten', page: '/work/maxine' });
  });

  it('unsafe next → 303 to /', async () => {
    const res = await handleLogin(post(good, 'https://evil.com'), env);
    expect(res.headers.get('location')).toBe('/');
  });

  it('wrong password → error=1, no cookie, nothing logged', async () => {
    const log = vi.fn(async () => {});
    const res = await handleLogin(post({ ...good, password: 'nope' }, '/work/maxine'), env, log);
    expect(res.headers.get('location')).toBe('/login?error=1&next=%2Fwork%2Fmaxine');
    expect(res.headers.get('set-cookie')).toBeNull();
    expect(log).not.toHaveBeenCalled();
  });

  it('right password but missing company → error=2, no cookie, nothing logged', async () => {
    const log = vi.fn(async () => {});
    const res = await handleLogin(post({ ...good, company: '' }, '/work/maxine'), env, log);
    expect(res.headers.get('location')).toBe('/login?error=2&next=%2Fwork%2Fmaxine');
    expect(res.headers.get('set-cookie')).toBeNull();
    expect(log).not.toHaveBeenCalled();
  });

  it('a logger that throws does not block login', async () => {
    const res = await handleLogin(post(good, '/'), env, async () => { throw new Error('boom'); });
    expect(res.headers.get('set-cookie')).toContain('oa_session=');
  });

  it('server not configured → never logs anyone in', async () => {
    const res = await handleLogin(post({ ...good, password: '' }), { SITE_PASSWORD: '', SESSION_SECRET: '' });
    expect(res.headers.get('set-cookie')).toBeNull();
  });
});

describe('handleLogin with several passwords', () => {
  it.each(['open sesame', 'dashboard2026'])('logs in with %s', async (pw) => {
    const res = await handleLogin(post({ ...good, password: pw }), { ...env, SITE_PASSWORD: 'open sesame, dashboard2026' });
    expect(res.status).toBe(303);
    expect(res.headers.get('set-cookie')).toContain('oa_session=');
  });
  it('rejects a password not in the list', async () => {
    const res = await handleLogin(post({ ...good, password: 'nope' }), { ...env, SITE_PASSWORD: 'open sesame, dashboard2026' });
    expect(res.headers.get('location')).toContain('error=1');
  });
});
