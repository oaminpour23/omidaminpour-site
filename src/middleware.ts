import { defineMiddleware } from 'astro:middleware';
import { SESSION_SECRET } from 'astro:env/server';
import { SESSION_COOKIE, verifySessionToken } from './lib/session';
import { isProtectedPath } from './lib/redirect';

export const onRequest = defineMiddleware(async (context, next) => {
  if (context.isPrerendered || !isProtectedPath(context.url.pathname)) return next();
  const token = context.cookies.get(SESSION_COOKIE)?.value;
  if (await verifySessionToken(token, SESSION_SECRET ?? '')) return next();
  const target = context.url.pathname + context.url.search;
  return context.redirect(`/login?next=${encodeURIComponent(target)}`, 307);
});
