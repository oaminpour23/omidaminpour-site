// Appends one row per visitor event to Omid's private "visitor log" Google Sheet.
// Logging must never block or break a visitor: logVisit times out and swallows errors.

export interface VisitEvent {
  event: 'login' | 'view' | 'open' | 'resume';
  name: string;
  company: string;
  page: string;
  time?: Date;
}

interface Deps { sheetId: string; getToken: () => Promise<string>; fetch: typeof fetch }

export async function appendVisit(e: VisitEvent, { sheetId, getToken, fetch }: Deps): Promise<void> {
  const url =
    `https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/${encodeURIComponent('A:E')}:append` +
    '?valueInputOption=RAW&insertDataOption=INSERT_ROWS';
  const row = [(e.time ?? new Date()).toISOString(), e.event, e.name, e.company, e.page];
  const res = await fetch(url, {
    method: 'POST',
    headers: { authorization: `Bearer ${await getToken()}`, 'content-type': 'application/json' },
    body: JSON.stringify({ values: [row] }),
  });
  if (!res.ok) throw new Error(`Sheets append failed: ${res.status}`);
}

/** Runs `append` with a timeout; never throws. `append` null = logging not configured. */
export async function logVisitWith(
  e: VisitEvent,
  append: ((e: VisitEvent) => Promise<void>) | null,
  timeoutMs = 1500,
): Promise<void> {
  if (!append) return;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      append(e),
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(`timed out after ${timeoutMs}ms`)), timeoutMs); }),
    ]);
  } catch (err) {
    console.error(`visitLog: could not log ${e.event} (${(err as Error).message})`);
  } finally {
    clearTimeout(timer);
  }
}
