import { describe, it, expect, vi } from 'vitest';
import { appendVisit, logVisitWith } from '../src/lib/visitLog';

const event = { event: 'view' as const, name: '=HYPERLINK("x")', company: 'Acme', page: '/work/maxine', time: new Date('2026-12-10T18:00:00Z') };

describe('appendVisit', () => {
  it('appends one RAW row to columns A:E', async () => {
    const fetch = vi.fn(async () => new Response('{}', { status: 200 }));
    await appendVisit(event, { sheetId: 'SHEET', getToken: async () => 'TOKEN', fetch });
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://sheets.googleapis.com/v4/spreadsheets/SHEET/values/A%3AE:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS');
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>).authorization).toBe('Bearer TOKEN');
    expect(JSON.parse(init.body as string)).toEqual({
      values: [['2026-12-10T18:00:00.000Z', 'view', '=HYPERLINK("x")', 'Acme', '/work/maxine']],
    });
  });

  it('throws on a non-2xx response', async () => {
    const fetch = vi.fn(async () => new Response('denied', { status: 403 }));
    await expect(appendVisit(event, { sheetId: 'S', getToken: async () => 't', fetch })).rejects.toThrow(/403/);
  });
});

describe('logVisitWith', () => {
  it('swallows failures', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    await expect(logVisitWith(event, async () => { throw new Error('down'); }, 50)).resolves.toBeUndefined();
    expect(err).toHaveBeenCalled();
    err.mockRestore();
  });

  it('gives up after the timeout', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    const t0 = Date.now();
    await logVisitWith(event, () => new Promise(() => {}), 50);
    expect(Date.now() - t0).toBeLessThan(1000);
    err.mockRestore();
  });

  it('skips quietly when not configured', async () => {
    const append = vi.fn();
    await logVisitWith(event, null, 50);
    expect(append).not.toHaveBeenCalled();
  });
});
