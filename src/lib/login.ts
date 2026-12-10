import { checkPassword, createSessionToken } from './session';
import { buildSessionCookie } from './cookie';
import { safeNext } from './redirect';

export interface AuthEnv {
  SITE_PASSWORD?: string;
  SESSION_SECRET?: string;
}

function seeOther(location: string, cookie?: string): Response {
  const headers = new Headers({ location });
  if (cookie) headers.set('set-cookie', cookie);
  return new Response(null, { status: 303, headers });
}

export async function handleLogin(request: Request, env: AuthEnv): Promise<Response> {
  const url = new URL(request.url);
  const next = safeNext(url.searchParams.get('next'));
  let password = '';
  try {
    const value = (await request.formData()).get('password');
    if (typeof value === 'string') password = value;
  } catch {
    /* no/invalid body → treated as wrong password */
  }
  const secret = env.SESSION_SECRET ?? '';
  if (!secret || !checkPassword(password, env.SITE_PASSWORD ?? '')) {
    return seeOther(`/login?error=1&next=${encodeURIComponent(next)}`);
  }
  const token = await createSessionToken(secret);
  return seeOther(next, buildSessionCookie(token, url.host));
}
