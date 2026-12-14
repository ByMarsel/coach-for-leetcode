import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AnyPattern, AnyRun } from './core.ts';
import { GROUPS, PATTERNS } from './index.ts';
import { bilingual, defineRunTests, howOk } from './run-checks.ts';

test('patterns with distinct ids and orders, every group used', () => {
  assert.equal(new Set(PATTERNS.map((p) => p.id)).size, PATTERNS.length);
  for (const g of GROUPS) {
    const orders = PATTERNS.filter((p) => p.group === g).map((p) => p.order);
    assert.ok(orders.length > 0, g);
    assert.equal(new Set(orders).size, orders.length, `${g}: two cards share an order`);
  }
});

for (const p of PATTERNS as AnyPattern[]) {
  test(`${p.id}: texts in English and Russian, a thumbnail`, () => {
    for (const k of ['name', 'short', 'recognise', 'idea'] as const) assert.ok(bilingual(p[k]), k);
    assert.ok(howOk(p.how), 'how steps');
    assert.ok(p.thumb().startsWith('<svg'));
  });

  test(`${p.id}: the idea in plain words, and where the pattern is used`, () => {
    // The idea says what the trick is and why it beats brute force; costs and steps live elsewhere.
    for (const t of [p.idea, ...(p.variants ?? []).map((v) => v.idea)]) if (t) for (const s of [t.en, t.ru]) assert.doesNotMatch(s, /O\(/, s);
    assert.ok(p.uses.length >= 2 && p.uses.length <= 4, `${p.uses.length} uses`);
    for (const u of p.uses) assert.ok(bilingual(u.name) && bilingual(u.text), 'use');
    assert.equal(new Set(p.uses.map((u) => u.name.en)).size, p.uses.length, 'uses repeat');
  });

  test(`${p.id}: the thumbnail's cells and nodes stay inside it, stroke included`, () => {
    const s = p.thumb();
    const [, vw, vh] = (s.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/) ?? []).map(Number);
    assert.ok(vw && vh, 'viewBox');
    const half = 0.75; // half of the widest stroke a thumbnail gets (1.5 in the extension)
    const num = (tag: string, k: string): number => Number(tag.match(new RegExp(`\\s${k}="(-?[\\d.]+)"`))?.[1]);
    for (const [tag] of s.matchAll(/<rect\b[^>]*>/g)) {
      const [x = NaN, y = NaN, w = NaN, h = NaN] = ['x', 'y', 'width', 'height'].map((k) => num(tag, k));
      assert.ok(x - half >= 0 && y - half >= 0 && x + w + half <= vw && y + h + half <= vh, `cut at the edge: ${tag}`);
    }
    for (const [tag] of s.matchAll(/<circle\b[^>]*>/g)) {
      const [cx = NaN, cy = NaN, r = NaN] = ['cx', 'cy', 'r'].map((k) => num(tag, k));
      assert.ok(cx - r - half >= 0 && cy - r - half >= 0 && cx + r + half <= vw && cy + r + half <= vh, `cut at the edge: ${tag}`);
    }
  });

  if (p.variants?.length)
    test(`${p.id}: every variant is named on the switch`, () => {
      const variants = p.variants ?? [];
      assert.ok(bilingual(p.label), 'the card names its own run');
      for (const v of variants) {
        assert.ok(bilingual(v.label), 'variant label');
        if (v.idea) assert.ok(bilingual(v.idea), 'variant idea');
        if (v.how) assert.ok(howOk(v.how), 'variant how steps');
      }
      assert.equal(new Set(variants.map((v) => v.id)).size, variants.length, 'variant ids repeat');
      for (const v of variants) assert.match(v.id, /^[a-z0-9]+(-[a-z0-9]+)*$/, `variant id ${v.id}`);
      const names = [p.label, ...variants.map((v) => v.label)];
      for (const lang of ['en', 'ru'] as const) assert.equal(new Set(names.map((t) => t?.[lang])).size, names.length, `${lang} labels repeat`);
    });
  else test(`${p.id}: no switch label without variants`, () => assert.equal(p.label, undefined));

  const runs: [string, AnyRun][] = [[p.id, p], ...(p.variants ?? []).map((v): [string, AnyRun] => [`${p.id} (${v.label.en})`, v])];
  for (const [title, run] of runs) defineRunTests(title, run);

  // A bare "the most money from houses [...]" leaves the reader guessing what is asked: say what is given,
  // ask the question, and end with the answer on the very data the picture shows.
  for (const [title, run] of runs)
    test(`${title}: the example is a whole problem that ends with its answer`, () => {
      const { en, ru } = run.example;
      assert.match(en, /^[a-z0-9"'`[]/, `en starts mid-sentence after "Example problem:": ${en}`);
      assert.match(ru, /^[а-яё0-9a-z"«[]/, `ru starts mid-sentence after "Пример задачи:": ${ru}`);
      assert.match(en, /[.?] Answer(, the order of the visit)?:? [^]+\.$/, `en ends with the answer: ${en}`);
      assert.match(ru, /[.?] Ответ( — порядок обхода)?:? [^]+\.$/, `ru ends with the answer: ${ru}`);
    });
}
