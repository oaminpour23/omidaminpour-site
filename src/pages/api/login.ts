import type { APIRoute } from 'astro';
import { SITE_PASSWORD, SESSION_SECRET } from 'astro:env/server';
import { handleLogin } from '../../lib/login';

export const prerender = false;

export const POST: APIRoute = ({ request }) => handleLogin(request, { SITE_PASSWORD, SESSION_SECRET });
