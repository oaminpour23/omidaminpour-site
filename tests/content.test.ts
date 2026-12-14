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
  it.each(files)('%s has a real screenshot in src/assets/work', (f) => {
    expect(existsSync(join(__dirname, '../src/assets/work', f.replace(/\.md$/, '.jpg')))).toBe(true);
  });
  it('no project still points at a placeholder thumbnail', () => {
    for (const f of files) expect(frontmatter(f).thumbnail).toBeUndefined();
  });
  it.each(files)('%s keeps interview-case company and product names out', (f) => {
    expect(readFileSync(join(dir, f), 'utf8')).not.toMatch(/doordash|dasher|intuit|turbotax|credit karma|quickbooks|protax/i);
  });
  it.each(['maxine.md', 'datain.md'])('%s has no placeholder text left', (f) => {
    expect(readFileSync(join(dir, f), 'utf8')).not.toMatch(/placeholder/i);
  });
  it('interview cases carry the simulated-data caveat', () => {
    for (const f of files) {
      const fm = frontmatter(f);
      if (fm.company) expect(fm.caseNote).toMatch(/interview case \(simulated data\)/);
    }
  });
});
