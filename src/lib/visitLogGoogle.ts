// Wires the visitor log to Google with the shared dashboard service account (secrets read at runtime).
import { JWT } from 'google-auth-library';
import { GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_PRIVATE_KEY, VISITOR_LOG_SHEET_ID } from 'astro:env/server';
import { appendVisit, logVisitWith, type VisitEvent } from './visitLog';

const normalizeKey = (raw: string) => raw.replace(/\\n/g, '\n');
let auth: JWT | undefined;

function configuredAppend(): ((e: VisitEvent) => Promise<void>) | null {
  if (!GOOGLE_SERVICE_ACCOUNT_EMAIL || !GOOGLE_PRIVATE_KEY || !VISITOR_LOG_SHEET_ID) return null;
  auth ??= new JWT({
    email: GOOGLE_SERVICE_ACCOUNT_EMAIL,
    key: normalizeKey(GOOGLE_PRIVATE_KEY),
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });
  const jwt = auth;
  return (e) =>
    appendVisit(e, {
      sheetId: VISITOR_LOG_SHEET_ID!,
      fetch,
      getToken: async () => {
        const { token } = await jwt.getAccessToken();
        if (!token) throw new Error('Google returned no access token');
        return token;
      },
    });
}

export const logVisit = (e: VisitEvent): Promise<void> => logVisitWith(e, configuredAppend());
