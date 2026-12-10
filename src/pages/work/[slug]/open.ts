// "Open the live dashboard": log the click, then send the visitor to the dashboard. Gated by middleware (/work/*).
import type { APIRoute } from 'astro';
import { getEntry } from 'astro:content';
import { logVisit } from '../../../lib/visitLogGoogle';

export const prerender = false;

export const GET: APIRoute = async ({ params, locals, redirect }) => {
  const entry = await getEntry('projects', params.slug!);
  const target = entry?.data.dashboardUrl;
  if (!target) return new Response('Not found', { status: 404 });
  const s = locals.session!;
  await logVisit({ event: 'open', name: s.name, company: s.company, page: target });
  return redirect(target, 302);
};
