import type { APIRoute } from 'astro';
import { buildClearCookie } from '../../lib/cookie';

export const prerender = false;

export const POST: APIRoute = ({ url }) =>
  new Response(null, { status: 303, headers: { location: '/', 'set-cookie': buildClearCookie(url.host) } });
