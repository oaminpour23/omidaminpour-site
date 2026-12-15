import { describe, it, expect } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { projectSchema } from '../src/lib/projectSchema';

const dir = join(__dirname, '../src/content/projects');
const files = readdirSync(dir).filter((f) => f.endsWith('.md'));

function frontmatter(file: string) {
  const m = /^---\n([\s\S]*?)\n---/.exec(readFileSync(join(dir, file), 'utf8'));
  if (!m) throw new Error(`${file} has no frontmatter`);
  return parse(m[1]);
}

describe('project content', () => {
  it('has the three launch projects', () => {
    expect(files.sort()).toEqual(['datain.md', 'maxine.md', 'program-hub.md']);
  });
  it.each(files)('%s matches the schema', (f) => {
    expect(() => projectSchema.parse(frontmatter(f))).not.toThrow();
  });
  it('order values are unique', () => {
    const orders = files.map((f) => frontmatter(f).order);
    expect(new Set(orders).size).toBe(orders.length);
  });
  const gated = files.filter((f) => frontmatter(f).dashboardUrl);
  it.each(gated)('%s has a real screenshot in src/assets/work', (f) => {
    expect(existsSync(join(__dirname, '../src/assets/work', f.replace(/\.md$/, '.jpg')))).toBe(true);
  });
  it('GitHub-only projects have no page of their own: no body text, no screenshot', () => {
    for (const f of files.filter((f) => !frontmatter(f).dashboardUrl)) {
      expect(readFileSync(join(dir, f), 'utf8').replace(/^---\n[\s\S]*?\n---\n?/, '').trim()).toBe('');
      expect(existsSync(join(__dirname, '../src/assets/work', f.replace(/\.md$/, '.jpg')))).toBe(false);
    }
  });
  it('no project still points at a placeholder thumbnail', () => {
    for (const f of files) expect(frontmatter(f).thumbnail).toBeUndefined();
  });
  it.each(files)('%s keeps interview-case company and product names out', (f) => {
    expect(readFileSync(join(dir, f), 'utf8')).not.toMatch(/doordash|dasher|intuit|turbotax|credit karma|quickbooks|protax/i);
  });
  it.each(files)('%s has no placeholder text left', (f) => {
    expect(readFileSync(join(dir, f), 'utf8')).not.toMatch(/placeholder/i);
  });
  it('interview cases carry the simulated-data caveat', () => {
    for (const f of files) {
      const fm = frontmatter(f);
      if (fm.company) expect(fm.caseNote).toMatch(/interview case \(simulated data\)/);
    }
  });
});

describe('home page contact', () => {
  const home = readFileSync(join(__dirname, '../src/pages/index.astro'), 'utf8');
  it('shows no location', () => expect(home).not.toMatch(/san diego/i));
  it('keeps the email, LinkedIn and résumé buttons', () => {
    expect(home).toContain('href="mailto:oaminpour@gmail.com"');
    expect(home).toContain('href="https://www.linkedin.com/in/omidamin/"');
    expect(home).toContain('href="/resume"');
  });
});

describe('login page show-password toggle', () => {
  const login = readFileSync(join(__dirname, '../src/pages/login.astro'), 'utf8');
  const toggle = /<button[^>]*id="toggle-password"[^>]*>/.exec(login)?.[0] ?? '';
  it('has a toggle beside the password field', () => expect(toggle).not.toBe(''));
  it('never submits the form', () => expect(toggle).toContain('type="button"'));
  it('is tied to the password field and starts hidden', () => {
    expect(toggle).toContain('aria-controls="password"');
    expect(toggle).toContain('aria-pressed="false"');
    expect(login).toMatch(/id="password"[^>]*type="password"|type="password"[^>]*id="password"/);
  });
  it('switches the field between password and text', () => {
    expect(login).toMatch(/\.type\s*=\s*show\s*\?\s*'text'\s*:\s*'password'/);
  });
});

describe('experience titles', () => {
  const home = readFileSync(join(__dirname, '../src/pages/index.astro'), 'utf8');
  it('uses "Team Lead, TPMs" for the 2018 – 2020 role', () => {
    expect(home).toContain("title: 'Team Lead, TPMs', org: 'Netflix, Creative Production', years: '2018 – 2020'");
    expect(home).not.toMatch(/Manager, TPM Team/);
  });
});
