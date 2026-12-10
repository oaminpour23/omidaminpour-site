import { SESSION_COOKIE, SESSION_MAX_AGE_S } from './session';
import { isOwnHost } from './redirect';

function hostname(host: string): string {
  return host.replace(/:\d+$/, '').toLowerCase();
}

/** Share the cookie across subdomains only on the real domain; previews and localhost get a host-only cookie. */
export function cookieDomainFor(host: string): string | undefined {
  return isOwnHost(hostname(host)) ? '.omidaminpour.com' : undefined;
}

function attrs(host: string, maxAge: number): string {
  const parts = ['Path=/', 'HttpOnly', 'SameSite=Lax', `Max-Age=${maxAge}`];
  if (hostname(host) !== 'localhost') parts.push('Secure');
  const domain = cookieDomainFor(host);
  if (domain) parts.push(`Domain=${domain}`);
  return parts.join('; ');
}

export function buildSessionCookie(token: string, host: string): string {
  return `${SESSION_COOKIE}=${token}; ${attrs(host, SESSION_MAX_AGE_S)}`;
}

export function buildClearCookie(host: string): string {
  return `${SESSION_COOKIE}=; ${attrs(host, 0)}`;
}
