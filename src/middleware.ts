import { defineMiddleware } from 'astro:middleware';
import { SESSION_SECRET } from 'astro:env/server';
import { SESSION_COOKIE, verifySessionToken } from './lib/session';
import { isProtectedPath, publicRedirect } from './lib/redirect';

export const onRequest = defineMiddleware(async (context, next) => {
  const external = publicRedirect(context.url.pathname);
  if (external) return context.redirect(external, 308);
  if (context.isPrerendered || !isProtectedPath(context.url.pathname)) return next();
  const session = await verifySessionToken(context.cookies.get(SESSION_COOKIE)?.value, SESSION_SECRET ?? '');
  if (session) {
    context.locals.session = session;
    return next();
  }
  const target = context.url.pathname + context.url.search;
  return context.redirect(`/login?next=${encodeURIComponent(target)}`, 307);
});
