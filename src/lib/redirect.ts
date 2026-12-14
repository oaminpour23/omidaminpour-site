const SITE = 'omidaminpour.com';

export function isOwnHost(hostname: string): boolean {
  return hostname === SITE || hostname.endsWith(`.${SITE}`);
}

/** Where to send someone after login. Only our own paths or https://*.omidaminpour.com. */
export function safeNext(next: string | null): string {
  if (!next) return '/';
  if (next.startsWith('/')) {
    return next.startsWith('//') || next.startsWith('/\\') ? '/' : next;
  }
  try {
    const u = new URL(next);
    if (u.protocol === 'https:' && !u.port && isOwnHost(u.hostname)) return next;
  } catch {
    /* not a URL */
  }
  return '/';
}

export function isProtectedPath(pathname: string): boolean {
  return pathname === '/work' || pathname.startsWith('/work/') || pathname === '/resume' || pathname === '/resume/';
}

const TEMPLATE_REPO = 'https://github.com/oaminpour23/tpm-dashboard-app';

/** Old project-page addresses for public work that now lives only on GitHub. Checked before the login gate. */
export function publicRedirect(pathname: string): string | null {
  return pathname === '/work/program-hub' || pathname === '/work/program-hub/' ? TEMPLATE_REPO : null;
}
