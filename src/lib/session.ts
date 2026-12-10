// Shared-password session tokens.
// Token format: "<expiresAtMs>.<hex HMAC-SHA256(secret, expiresAtMs)>"
// The dashboard repos keep a copy of verifySessionToken — keep the format in sync.

export const SESSION_COOKIE = 'oa_session';
export const SESSION_MAX_AGE_S = 2592000; // 30 days

const enc = new TextEncoder();

async function hmacHex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function constantTimeEqual(a: string, b: string): boolean {
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  let diff = ab.length ^ bb.length;
  const len = Math.max(ab.length, bb.length);
  for (let i = 0; i < len; i++) diff |= (ab[i] ?? 0) ^ (bb[i] ?? 0);
  return diff === 0;
}

export async function createSessionToken(secret: string, now: number = Date.now()): Promise<string> {
  const exp = String(now + SESSION_MAX_AGE_S * 1000);
  return `${exp}.${await hmacHex(secret, exp)}`;
}

export async function verifySessionToken(
  token: string | undefined,
  secret: string,
  now: number = Date.now(),
): Promise<boolean> {
  if (!token || !secret) return false;
  const m = /^(\d+)\.([0-9a-f]{64})$/.exec(token);
  if (!m) return false;
  const [, exp, mac] = m;
  if (Number(exp) < now) return false;
  return constantTimeEqual(mac, await hmacHex(secret, exp));
}

export function checkPassword(input: string, expected: string): boolean {
  if (!expected) return false;
  return constantTimeEqual(input.trim(), expected);
}
