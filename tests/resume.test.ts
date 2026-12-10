import { describe, it, expect, vi } from 'vitest';
import { fetchResume, RESUME_FILENAME } from '../src/lib/resume';

const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46]); // "%PDF"
const ok = () => vi.fn(async () => new Response(pdf, { status: 200 }));

describe('fetchResume', () => {
  it('downloads the Drive file with the bearer token and serves it as an inline PDF', async () => {
    const f = ok();
    const res = await fetchResume('FILE123', { getToken: async () => 'tok', fetch: f as unknown as typeof fetch });
    expect(f).toHaveBeenCalledWith(
      'https://www.googleapis.com/drive/v3/files/FILE123?alt=media',
      { headers: { authorization: 'Bearer tok' } },
    );
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('application/pdf');
    expect(res.headers.get('content-disposition')).toBe(`inline; filename="${RESUME_FILENAME}"`);
    expect(res.headers.get('cache-control')).toBe('private, no-store');
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(pdf);
  });

  it('names the download "December 2026 Resume"', () => {
    expect(RESUME_FILENAME).toBe('Omid Aminpour - December 2026 Resume.pdf');
  });

  it('url-encodes the file id', async () => {
    const f = ok();
    await fetchResume('a/b?c', { getToken: async () => 't', fetch: f as unknown as typeof fetch });
    expect(f.mock.calls[0][0]).toBe('https://www.googleapis.com/drive/v3/files/a%2Fb%3Fc?alt=media');
  });

  it('returns 503 when no file is configured, without calling Google', async () => {
    const f = ok();
    const res = await fetchResume(undefined, { getToken: async () => 't', fetch: f as unknown as typeof fetch });
    expect(res.status).toBe(503);
    expect(f).not.toHaveBeenCalled();
  });

  it('returns 502 when Drive refuses (e.g. file not shared with the service account)', async () => {
    const f = vi.fn(async () => new Response('nope', { status: 404 }));
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await fetchResume('X', { getToken: async () => 't', fetch: f as unknown as typeof fetch });
    expect(res.status).toBe(502);
    expect(res.headers.get('content-type')).toMatch(/text\/plain/);
    spy.mockRestore();
  });

  it('returns 502 when getting a token throws', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await fetchResume('X', { getToken: async () => { throw new Error('bad key'); }, fetch: ok() as unknown as typeof fetch });
    expect(res.status).toBe(502);
    spy.mockRestore();
  });
});
