import { checkPassword, createSessionToken, type Identity } from './session';
import { buildSessionCookie } from './cookie';
import { safeNext } from './redirect';
import type { VisitEvent } from './visitLog';

export interface AuthEnv {
  SITE_PASSWORD?: string;
  SESSION_SECRET?: string;
}

const MAX_FIELD = 80;

export function parseIdentity(form: FormData): Identity | null {
  const field = (k: string) => {
    const v = form.get(k);
    return typeof v === 'string' ? v.trim().slice(0, MAX_FIELD) : '';
  };
  const name = field('name');
  const company = field('company');
  return name && company ? { name, company } : null;
}

function seeOther(location: string, cookie?: string): Response {
  const headers = new Headers({ location });
  if (cookie) headers.set('set-cookie', cookie);
  return new Response(null, { status: 303, headers });
}

export async function handleLogin(
  request: Request,
  env: AuthEnv,
  log: (e: VisitEvent) => Promise<void> = async () => {},
): Promise<Response> {
  const url = new URL(request.url);
  const next = safeNext(url.searchParams.get('next'));
  const fail = (code: 1 | 2) => seeOther(`/login?error=${code}&next=${encodeURIComponent(next)}`);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail(1);
  }
  const password = form.get('password');
  const secret = env.SESSION_SECRET ?? '';
  if (!secret || typeof password !== 'string' || !checkPassword(password, env.SITE_PASSWORD ?? '')) return fail(1);

  const who = parseIdentity(form);
  if (!who) return fail(2);

  try {
    await log({ event: 'login', ...who, page: next });
  } catch {
    /* logging never blocks login */
  }
  const token = await createSessionToken(secret, who);
  return seeOther(next, buildSessionCookie(token, url.host));
}
