import { describe, it, expect } from 'vitest';
import { safeNext, isProtectedPath, publicRedirect } from '../src/lib/redirect';

describe('safeNext', () => {
  it.each([
    ['/work/maxine', '/work/maxine'],
    ['/work/maxine?tab=risks', '/work/maxine?tab=risks'],
    ['https://maxine.omidaminpour.com/x', 'https://maxine.omidaminpour.com/x'],
    ['https://omidaminpour.com/work/datain', 'https://omidaminpour.com/work/datain'],
  ])('allows %s', (input, out) => expect(safeNext(input)).toBe(out));

  it.each([
    ['//evil.com'],
    ['/\\evil.com'],
    ['https://evil.com'],
    ['https://omidaminpour.com.evil.com'],
    ['https://evilomidaminpour.com'],
    ['http://maxine.omidaminpour.com/'],
    ['javascript:alert(1)'],
    ['work/maxine'],
    [''],
  ])('rejects %s', (input) => expect(safeNext(input)).toBe('/'));

  it('rejects null', () => expect(safeNext(null)).toBe('/'));
});

describe('isProtectedPath', () => {
  it.each(['/work', '/work/', '/work/maxine', '/resume', '/resume/'])('%s is protected', (p) => expect(isProtectedPath(p)).toBe(true));
  it.each(['/', '/login', '/workshop', '/api/login', '/resumes'])('%s is public', (p) => expect(isProtectedPath(p)).toBe(false));
});

describe('publicRedirect', () => {
  it.each(['/work/program-hub', '/work/program-hub/'])('%s goes straight to the public template on GitHub', (p) =>
    expect(publicRedirect(p)).toBe('https://github.com/oaminpour23/tpm-dashboard-app'));
  it.each(['/work/maxine', '/work/datain', '/work', '/', '/work/program-hub/open'])('%s has no public redirect', (p) =>
    expect(publicRedirect(p)).toBeNull());
});
