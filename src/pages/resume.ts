// GET /resume — logged-in visitors only (middleware gates it). Logs a "resume" row, then serves the PDF from Drive.
import type { APIRoute } from 'astro';
import { RESUME_FILE_ID } from 'astro:env/server';
import { fetchResume } from '../lib/resume';
import { googleTokenGetter } from '../lib/google';
import { logVisit } from '../lib/visitLogGoogle';

export const prerender = false;

export const GET: APIRoute = async ({ locals }) => {
  const s = locals.session;
  if (s) await logVisit({ event: 'resume', name: s.name, company: s.company, page: '/resume' });
  const getToken = googleTokenGetter();
  if (!getToken) return fetchResume(undefined, { getToken: async () => '', fetch });
  return fetchResume(RESUME_FILE_ID, { getToken, fetch });
};
