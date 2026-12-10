import { describe, it, expect } from 'vitest';
import { handleLogin } from '../src/lib/login';
import { verifySessionToken } from '../src/lib/session';

const env = { SITE_PASSWORD: 'open sesame', SESSION_SECRET: 's'.repeat(64) };

function post(password: string | null, next?: string, host = 'omidaminpour.com') {
  const body = new URLSearchParams();
  if (password !== null) body.set('password', password);
  const q = next === undefined ? '' : `?next=${encodeURIComponent(next)}`;
  return new Request(`https://${host}/api/login${q}`, {
    method: 'POST',
    body,
    headers: { 'content-type': 'application/x-www-form-urlencoded', host },
  });
}

describe('handleLogin', () => {
  it('right password → 303 to next with a valid session cookie', async () => {
    const res = await handleLogin(post('open sesame\n', '/work/maxine'), env);
    expect(res.status).toBe(303);
    expect(res.headers.get('location')).toBe('/work/maxine');
    const cookie = res.headers.get('set-cookie')!;
    expect(cookie).toContain('oa_session=');
    expect(cookie).toContain('HttpOnly');
    const token = /oa_session=([^;]+)/.exec(cookie)![1];
    expect(await verifySessionToken(token, env.SESSION_SECRET)).toBe(true);
  });

  it('right password with unsafe next → 303 to /', async () => {
    const res = await handleLogin(post('open sesame', 'https://evil.com'), env);
    expect(res.headers.get('location')).toBe('/');
  });

  it('wrong password → 303 back to login with error, no cookie', async () => {
    const res = await handleLogin(post('nope', '/work/maxine'), env);
    expect(res.status).toBe(303);
    expect(res.headers.get('location')).toBe('/login?error=1&next=%2Fwork%2Fmaxine');
    expect(res.headers.get('set-cookie')).toBeNull();
  });

  it('missing password field → error, no cookie', async () => {
    const res = await handleLogin(post(null), env);
    expect(res.headers.get('location')).toBe('/login?error=1&next=%2F');
    expect(res.headers.get('set-cookie')).toBeNull();
  });

  it('server not configured → never logs anyone in', async () => {
    const res = await handleLogin(post(''), { SITE_PASSWORD: '', SESSION_SECRET: '' });
    expect(res.headers.get('set-cookie')).toBeNull();
  });
});
