// Serves Omid's résumé PDF from a private Google Drive file (shared view-only with the service account).
// The PDF is never committed: the repo is public and the résumé has a phone number on it.

export const RESUME_FILENAME = 'Omid Aminpour - December 2026 Resume.pdf';

interface Deps { getToken: () => Promise<string>; fetch: typeof fetch }

const text = (status: number, body: string) =>
  new Response(body, { status, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });

export async function fetchResume(fileId: string | undefined, { getToken, fetch }: Deps): Promise<Response> {
  if (!fileId) return text(503, 'Résumé not available yet.');
  try {
    const res = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`, {
      headers: { authorization: `Bearer ${await getToken()}` },
    });
    if (!res.ok || !res.body) throw new Error(`Drive download failed: ${res.status}`);
    return new Response(res.body, {
      status: 200,
      headers: {
        'content-type': 'application/pdf',
        'content-disposition': `inline; filename="${RESUME_FILENAME}"`,
        'cache-control': 'private, no-store',
      },
    });
  } catch (err) {
    console.error(`resume: ${(err as Error).message}`);
    return text(502, 'Résumé is temporarily unavailable. Please try again, or email oaminpour@gmail.com.');
  }
}
