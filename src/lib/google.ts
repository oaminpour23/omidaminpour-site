// One Google service-account token for the site: append to the visitor sheet, read the résumé from Drive.
import { JWT } from 'google-auth-library';
import { GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_PRIVATE_KEY } from 'astro:env/server';

const normalizeKey = (raw: string) => raw.replace(/\\n/g, '\n');
let auth: JWT | undefined;

/** null when the service account isn't configured. */
export function googleTokenGetter(): (() => Promise<string>) | null {
  if (!GOOGLE_SERVICE_ACCOUNT_EMAIL || !GOOGLE_PRIVATE_KEY) return null;
  auth ??= new JWT({
    email: GOOGLE_SERVICE_ACCOUNT_EMAIL,
    key: normalizeKey(GOOGLE_PRIVATE_KEY),
    scopes: ['https://www.googleapis.com/auth/spreadsheets', 'https://www.googleapis.com/auth/drive.readonly'],
  });
  const jwt = auth;
  return async () => {
    const { token } = await jwt.getAccessToken();
    if (!token) throw new Error('Google returned no access token');
    return token;
  };
}
