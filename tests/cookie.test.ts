import { describe, it, expect } from 'vitest';
import { cookieDomainFor, buildSessionCookie, buildClearCookie } from '../src/lib/cookie';

describe('cookieDomainFor', () => {
  it.each(['omidaminpour.com', 'www.omidaminpour.com', 'omidaminpour.com:443'])('%s → shared domain', (h) =>
    expect(cookieDomainFor(h)).toBe('.omidaminpour.com'));
  it.each(['x.vercel.app', 'localhost:4321', 'omidaminpour.com.evil.com', 'evilomidaminpour.com'])('%s → none', (h) =>
    expect(cookieDomainFor(h)).toBeUndefined());
});

describe('buildSessionCookie', () => {
  it('sets secure attributes and shared domain on prod host', () => {
    const c = buildSessionCookie('123.abc', 'omidaminpour.com');
    expect(c).toContain('oa_session=123.abc');
    for (const part of ['HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/', 'Max-Age=2592000', 'Domain=.omidaminpour.com'])
      expect(c).toContain(part);
  });
  it('omits Domain on preview hosts', () => {
    expect(buildSessionCookie('t', 'site-git-x-oaminpour23.vercel.app')).not.toContain('Domain=');
  });
  it('omits Secure on localhost so dev login works over http', () => {
    expect(buildSessionCookie('t', 'localhost:4321')).not.toContain('Secure');
  });
});

describe('buildClearCookie', () => {
  it('expires the cookie on the same domain', () => {
    const c = buildClearCookie('www.omidaminpour.com');
    expect(c).toContain('oa_session=;');
    expect(c).toContain('Max-Age=0');
    expect(c).toContain('Domain=.omidaminpour.com');
  });
});
