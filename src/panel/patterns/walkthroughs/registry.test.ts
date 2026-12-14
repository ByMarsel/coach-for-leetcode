// The registry is one list per card (by-pattern/<card>.ts), so walkthroughs of different cards never edit the same file.
// These checks keep it whole: every walkthrough file is listed exactly once, and in its own card's list.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PATTERNS } from '../index.ts';
import type { AnyWalkthrough } from '../core.ts';
import { WALKTHROUGHS } from './index.ts';

const DIR = dirname(fileURLToPath(import.meta.url));
const ids = PATTERNS.map((p) => p.id);

test('there is one list per card, and no list without a card', () => {
  const lists = readdirSync(join(DIR, 'by-pattern')).filter((f) => f.endsWith('.ts')).map((f) => f.slice(0, -3));
  assert.deepEqual([...lists].sort(), [...ids].sort());
});

test('each card list holds only walkthroughs of that card', async () => {
  for (const id of ids) {
    const list: AnyWalkthrough[] = (await import(join(DIR, 'by-pattern', `${id}.ts`))).default;
    for (const w of list) assert.equal(w.pattern, id, `${w.slug} is listed in by-pattern/${id}.ts but practises ${w.pattern}`);
  }
});

test('every walkthrough file is listed exactly once', async () => {
  const files = readdirSync(DIR).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts') && f !== 'index.ts');
  for (const f of files) {
    if (!/^export default walkthrough;$/m.test(readFileSync(join(DIR, f), 'utf8'))) continue; // a helper, not a walkthrough
    const w: AnyWalkthrough = (await import(join(DIR, f))).default;
    const n = WALKTHROUGHS.filter((x) => x === w).length;
    assert.equal(n, 1, `${f}: listed ${n} times; add it to by-pattern/${w.pattern}.ts`);
  }
});
