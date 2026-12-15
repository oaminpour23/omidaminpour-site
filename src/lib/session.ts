// Shared-password session tokens that carry the visitor's name and company.
// Token format: "<base64url(JSON {exp, n, c})>.<hex HMAC-SHA256(secret, firstPart)>"
// The dashboard repos keep a copy of verifySessionToken — keep the format in sync.

export const SESSION_COOKIE = 'oa_session';
export const SESSION_MAX_AGE_S = 2592000; // 30 days

export interface Identity { name: string; company: string }
export interface Session extends Identity { exp: number }

const enc = new TextEncoder();
const dec = new TextDecoder();

function toBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(s: string): Uint8Array {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function hmacHex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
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

export async function createSessionToken(secret: string, who: Identity, now: number = Date.now()): Promise<string> {
  const body = toBase64Url(enc.encode(JSON.stringify({ exp: now + SESSION_MAX_AGE_S * 1000, n: who.name, c: who.company })));
  return `${body}.${await hmacHex(secret, body)}`;
}

export async function verifySessionToken(
  token: string | undefined,
  secret: string,
  now: number = Date.now(),
): Promise<Session | null> {
  if (!token || !secret) return null;
  const m = /^([A-Za-z0-9_-]+)\.([0-9a-f]{64})$/.exec(token);
  if (!m) return null;
  const [, body, mac] = m;
  if (!constantTimeEqual(mac, await hmacHex(secret, body))) return null;
  try {
    const p = JSON.parse(dec.decode(fromBase64Url(body)));
    if (typeof p?.exp !== 'number' || typeof p.n !== 'string' || typeof p.c !== 'string') return null;
    if (p.exp < now) return null;
    return { exp: p.exp, name: p.n, company: p.c };
  } catch {
    return null;
  }
}

/** `expected` is one password or a comma-separated list (SITE_PASSWORD); any entry matches. */
export function checkPassword(input: string, expected: string): boolean {
  const given = input.trim();
  const passwords = expected.split(',').map((p) => p.trim()).filter(Boolean);
  let ok = false;
  for (const p of passwords) ok = constantTimeEqual(given, p) || ok; // check every entry, no early exit
  return ok;
}
